# Software requirements specification

## Current executable requirements
- Node 22+ workspace with React/Vite web and NestJS API.
- Python 3.12 FastAPI AI service.
- PostgreSQL with pgvector extension; Redis and MinIO are present in local Compose.
- Registration validates email, name and a minimum 12-character password; passwords are stored as Argon2id hashes.
- AI internal endpoints require a shared service key.
- AI ingestion accepts PDF/TXT up to 20 MiB and scopes writes and retrieval to the supplied user ID.

## Planned requirements
Refresh/revocation flows, per-request JWT guards, document CRUD, storage management, asynchronous queue ingestion, durable conversation/message APIs, server-side chat proxy/SSE, rate limits, reset-password, full accessibility validation and operations requirements are not yet implemented.
