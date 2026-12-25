import hmac
import json
import logging
import os
from pathlib import Path
from typing import Annotated, Iterator

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from psycopg import connect
from psycopg.rows import dict_row

from app.rag import (
    build_citations,
    build_rag_prompt,
    chunk_text,
    extract_pages,
    validate_cited_sources,
    with_retry,
)

load_dotenv(Path(__file__).resolve().parents[3] / ".env")
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("ai-service")

app = FastAPI(title="Knowledge Assistant AI Service", version="0.2.0")

# Backward-compatible alias for unit tests
_chunks = chunk_text


def require_service_key(
    value: Annotated[str | None, Header(alias="X-AI-Service-Key")] = None,
) -> None:
    expected = os.getenv("AI_SERVICE_KEY")
    if not expected or not value or not hmac.compare_digest(value, expected):
        raise HTTPException(status_code=401, detail="Invalid internal service credentials")


class AskRequest(BaseModel):
    user_id: str = Field(min_length=1, max_length=128)
    question: str = Field(min_length=1, max_length=8000)
    collection_id: str | None = Field(default=None, max_length=128)
    top_k: int = Field(default=5, ge=1, le=12)
    min_similarity: float = Field(default=0.25, ge=0.0, le=1.0)


class AskResponse(BaseModel):
    answer: str
    citations: list[dict]
    tokens_input: int = 0
    tokens_output: int = 0


def _client() -> genai.Client:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not configured")
    return genai.Client(api_key=key)


def _db_connection():
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise HTTPException(status_code=503, detail="DATABASE_URL is not configured")
    return connect(database_url, row_factory=dict_row)


def _embed(text: str, task_type: str = "RETRIEVAL_QUERY") -> list[float]:
    def _call() -> list[float]:
        result = _client().models.embed_content(
            model=os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001"),
            contents=text,
            config=types.EmbedContentConfig(task_type=task_type, output_dimensionality=1536),
        )
        if not result.embeddings or not result.embeddings[0].values:
            raise RuntimeError("Embedding provider returned no vector")
        return result.embeddings[0].values

    return with_retry(_call)


def _retrieve_matches(request: AskRequest, embedding: list[float]) -> list[dict]:
    vector_literal = str(embedding)
    with _db_connection() as connection:
        with connection.cursor() as cursor:
            if request.collection_id:
                cursor.execute(
                    'SELECT c.content, c."pageNumber", d.id AS "documentId", d.name AS "documentName", '
                    '(1 - (c.embedding <=> %s::vector)) AS similarity '
                    'FROM "DocumentChunk" c '
                    'JOIN "Document" d ON d.id = c."documentId" '
                    'JOIN "CollectionDocument" cd ON cd."documentId" = d.id '
                    'WHERE c."userId" = %s AND d."userId" = %s AND d.status = %s '
                    'AND cd."collectionId" = %s '
                    'AND (1 - (c.embedding <=> %s::vector)) >= %s '
                    'ORDER BY c.embedding <=> %s::vector LIMIT %s',
                    (
                        vector_literal,
                        request.user_id,
                        request.user_id,
                        "COMPLETED",
                        request.collection_id,
                        vector_literal,
                        request.min_similarity,
                        vector_literal,
                        request.top_k,
                    ),
                )
            else:
                cursor.execute(
                    'SELECT c.content, c."pageNumber", d.id AS "documentId", d.name AS "documentName", '
                    '(1 - (c.embedding <=> %s::vector)) AS similarity '
                    'FROM "DocumentChunk" c '
                    'JOIN "Document" d ON d.id = c."documentId" '
                    'WHERE c."userId" = %s AND d."userId" = %s AND d.status = %s '
                    'AND (1 - (c.embedding <=> %s::vector)) >= %s '
                    'ORDER BY c.embedding <=> %s::vector LIMIT %s',
                    (
                        vector_literal,
                        request.user_id,
                        request.user_id,
                        "COMPLETED",
                        vector_literal,
                        request.min_similarity,
                        vector_literal,
                        request.top_k,
                    ),
                )
            return cursor.fetchall()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/internal/v1/documents/{document_id}/ingest", dependencies=[Depends(require_service_key)])
async def ingest_document(document_id: str, user_id: str, file: UploadFile = File(...)) -> dict:
    if file.content_type not in {"application/pdf", "text/plain"}:
        raise HTTPException(status_code=415, detail="Only PDF and plain-text files are supported")
    content = await file.read(20 * 1024 * 1024 + 1)
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds the 20 MiB limit")
    try:
        pages = extract_pages(content, file.content_type)
    except Exception as exc:
        logger.warning("Document text extraction failed for %s: %s", document_id, exc)
        raise HTTPException(status_code=422, detail="Could not extract text from the uploaded file") from exc

    chunks = [(page_number, chunk) for page_number, text in enumerate(pages, start=1) for chunk in chunk_text(text)]
    if not chunks:
        raise HTTPException(status_code=422, detail="No extractable text was found")

    try:
        with _db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    'SELECT id FROM "Document" WHERE id = %s AND "userId" = %s',
                    (document_id, user_id),
                )
                if cursor.fetchone() is None:
                    raise HTTPException(status_code=404, detail="Document not found")
                cursor.execute('DELETE FROM "DocumentChunk" WHERE "documentId" = %s', (document_id,))
                for page_number, text in chunks:
                    vector = _embed(text, task_type="RETRIEVAL_DOCUMENT")
                    cursor.execute(
                        'INSERT INTO "DocumentChunk" (id, "documentId", "userId", "pageNumber", content, embedding) '
                        'VALUES (gen_random_uuid()::text, %s, %s, %s, %s, %s::vector)',
                        (document_id, user_id, page_number, text, str(vector)),
                    )
                cursor.execute(
                    'UPDATE "Document" SET status = %s, "pageCount" = %s, "chunkCount" = %s, '
                    'failure = NULL, "updatedAt" = NOW() WHERE id = %s AND "userId" = %s',
                    ("COMPLETED", len(pages), len(chunks), document_id, user_id),
                )
        return {
            "document_id": document_id,
            "status": "COMPLETED",
            "pages": len(pages),
            "chunks": len(chunks),
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Document ingestion failed for %s", document_id)
        raise HTTPException(status_code=500, detail="Document ingestion failed") from exc


@app.post("/internal/v1/ask", response_model=AskResponse, dependencies=[Depends(require_service_key)])
def ask(request: AskRequest) -> AskResponse:
    try:
        embedding = _embed(request.question, task_type="RETRIEVAL_QUERY")
        matches = _retrieve_matches(request, embedding)
        if not matches:
            return AskResponse(
                answer="I couldn't find supporting information in your uploaded documents above the relevance threshold.",
                citations=[],
            )

        citations = build_citations(matches)
        prompt = build_rag_prompt(request.question, matches)

        response = with_retry(
            lambda: _client().models.generate_content(
                model=os.getenv("GEMINI_MODEL", "gemini-3.8-flash"),
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.2),
            )
        )
        answer = response.text or "The model returned an empty answer."
        validated = validate_cited_sources(answer, citations)
        usage = getattr(response, "usage_metadata", None)
        return AskResponse(
            answer=answer,
            citations=validated,
            tokens_input=getattr(usage, "prompt_token_count", 0) or 0,
            tokens_output=getattr(usage, "candidates_token_count", 0) or 0,
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("RAG request failed")
        raise HTTPException(status_code=502, detail="AI request could not be completed") from exc


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@app.post("/internal/v1/ask/stream", dependencies=[Depends(require_service_key)])
def ask_stream(request: AskRequest) -> StreamingResponse:
    def event_stream() -> Iterator[str]:
        try:
            embedding = _embed(request.question, task_type="RETRIEVAL_QUERY")
            matches = _retrieve_matches(request, embedding)
            if not matches:
                yield _sse(
                    "token",
                    {
                        "text": "I couldn't find supporting information in your uploaded documents above the relevance threshold."
                    },
                )
                return

            citations = build_citations(matches)
            for citation in citations:
                yield _sse("citation", citation)

            prompt = build_rag_prompt(request.question, matches)
            tokens_input = 0
            tokens_output = 0

            stream = _client().models.generate_content_stream(
                model=os.getenv("GEMINI_MODEL", "gemini-3.8-flash"),
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.2),
            )
            for chunk in stream:
                text = getattr(chunk, "text", None)
                if text:
                    yield _sse("token", {"text": text})
                usage = getattr(chunk, "usage_metadata", None)
                if usage:
                    tokens_input = getattr(usage, "prompt_token_count", tokens_input) or tokens_input
                    tokens_output = getattr(usage, "candidates_token_count", tokens_output) or tokens_output

            yield _sse("usage", {"tokens_input": tokens_input, "tokens_output": tokens_output})
        except HTTPException as exc:
            yield _sse("error", {"message": str(exc.detail)})
        except Exception as exc:
            logger.exception("Streaming RAG request failed")
            yield _sse("error", {"message": str(exc)})

    return StreamingResponse(event_stream(), media_type="text/event-stream")
