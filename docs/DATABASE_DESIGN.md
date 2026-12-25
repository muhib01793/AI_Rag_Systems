# Database design

Prisma models define users, refresh-token records, documents/status, chunks, conversations and messages. User-owned document and conversation lists have compound indexes; messages are indexed by conversation and timestamp. `DocumentChunk.embedding` is PostgreSQL `vector(3072)` and is accessed with SQL by the AI service.

The initial Prisma migration is checked in at `apps/api/prisma/migrations/20261225000000_initial/`. It was not applied in this environment because the Docker engine was unavailable. The `RefreshToken` model is schema groundwork only: issuing, rotating and revoking tokens is not implemented. Audit logs, collections, usage records and ingestion-job entities remain planned. `infrastructure/postgres/init.sql` enables pgvector in a new local database. Use Prisma migrations for schema changes and validate the actual Gemini embedding dimensionality before changing the vector column.
