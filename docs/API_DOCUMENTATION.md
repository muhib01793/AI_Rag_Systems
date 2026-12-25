# API documentation

NestJS Swagger UI: `http://localhost:3000/api/docs`.

Implemented routes:

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | API liveness |
| POST | `/api/v1/auth/register` | Create account and return short-lived JWT |
| POST | `/api/v1/auth/login` | Verify credentials and return short-lived JWT |

FastAPI routes:

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | none | AI service liveness |
| POST | `/internal/v1/documents/{document_id}/ingest?user_id=...` | `X-AI-Service-Key` | Extract, chunk, embed and persist a file |
| POST | `/internal/v1/ask` | `X-AI-Service-Key` | Retrieve excerpts and generate a grounded answer |

The AI endpoints are internal-only. Public document, collection, conversation, chat/SSE, profile, usage, and refresh routes are not implemented. Request and response contracts may evolve while the project remains pre-release.
