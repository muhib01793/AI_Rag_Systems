# Project overview

Northstar is a multi-service starter for document-grounded question answering. The intended trust boundary places the browser behind the NestJS API; the API owns user identity and business authorization; the Python service performs text extraction, embeddings, retrieval and generation; PostgreSQL with pgvector stores records and vectors. Redis and MinIO are provisioned locally for future queue and object-storage integrations.

The present implementation is an early vertical foundation, not the completed enterprise product. See [Project status](PROJECT_STATUS.md) for precise implementation boundaries.
