# Project status

**Status: early foundation / not production-ready.** The GitHub repository was empty when implementation began. This document distinguishes running pieces from the larger requested product.

| Area | Status |
|---|---|
| Workspace and service scaffolding | Implemented |
| Registration and password login | Implemented; access JWT only |
| User/document/conversation Prisma data model | Implemented; initial migration is checked in but application is not validated |
| Gemini text embeddings and grounded retrieval prototype | Implemented in AI service; requires PostgreSQL, pgvector, Gemini key and a pre-created document |
| PDF/TXT extraction endpoint | Implemented behind internal service key |
| React workspace and sign-in/register surfaces | Implemented; most workspace actions are placeholders |
| End-user document upload/storage and ownership UI | Not implemented |
| Refresh-token rotation, reset-password, profile/session APIs | Not implemented |
| Chat persistence, citations UI, streaming through API | Not implemented |
| BullMQ ingestion, MinIO integration, retry operations | Not implemented |
| Automated migrations, comprehensive automated tests, CI/CD | Not implemented |
| Production deployment, backups, monitoring and security review | Not implemented |

`docker compose up --build` is supplied as a local integration starting point, but has not been validated as a complete production deployment. Gemini calls require a valid API key. Apply Prisma migrations before starting dependent API features.
