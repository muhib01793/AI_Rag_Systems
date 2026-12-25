# System architecture

```text
Browser (React/Vite) ── REST ──> NestJS API ── Prisma ──> PostgreSQL + pgvector
                                      │
                                      ├── internal HTTP (shared key) ──> FastAPI / Gemini
                                      ├── Redis (provisioned; worker integration pending)
                                      └── MinIO (provisioned; storage integration pending)
```

The web app must never receive Gemini credentials. NestJS is intended to be the public API boundary. The current AI routes are internal endpoints and should not be exposed publicly; they accept the owner identifier from the caller and depend on the caller to establish that identity. Before production, add authenticated API-to-AI calls, ownership-protected resource routes, queue workers, object-storage integration, timeouts, rate limits, and observability.

## Service responsibilities
- Web: responsive UI, authentication form, workspace shell.
- API: account creation/login, Prisma schema, API docs.
- AI: PDF/TXT extraction, chunking, Gemini embeddings, vector retrieval and evidence-bounded answer generation.
- Infrastructure: local dependencies through Compose.
