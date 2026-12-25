# Document ingestion

The internal FastAPI endpoint accepts a PDF or UTF-8 text upload up to 20 MiB, extracts page text, normalizes whitespace, creates overlapping chunks, requests one Gemini embedding per chunk, and writes chunk rows and the document completion status. Extraction and provider errors are returned explicitly.

This current path is synchronous and is not end-user ready: it does not store originals in MinIO, mark QUEUED/PROCESSING before work, use BullMQ, batch embeddings, implement idempotency/retries, or authorize a caller beyond the shared service key. Those are prerequisites for production ingestion.
