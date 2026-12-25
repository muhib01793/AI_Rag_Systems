# Northstar — AI Knowledge Assistant

Northstar is the foundation of a private document Q&A workspace. This repository is a newly initialized implementation and is deliberately honest about its current scope: account registration/login and an AI-service ingestion/retrieval prototype are present; production document management, durable refresh sessions, full conversation persistence, streaming generation, and production deployment hardening remain future work.

## Architecture

- `apps/web`: React, TypeScript, Vite, Tailwind CSS, React Router and TanStack Query.
- `apps/api`: NestJS REST API, Prisma/PostgreSQL data model and migration, Argon2id password hashing and Swagger.
- `apps/ai-service`: FastAPI service for PDF/TXT extraction, Gemini embeddings, pgvector retrieval and grounded answer generation.
- `infrastructure`: PostgreSQL/pgvector initialization; Docker Compose also provisions Redis and MinIO.

## Quick start

1. Copy `.env.example` to `.env`. Replace both JWT and internal-service keys with random values. Add `GEMINI_API_KEY` to enable Gemini features.
2. Start infrastructure: `docker compose up -d postgres redis minio`.
3. Install JavaScript dependencies: `npm install`.
4. Generate Prisma Client and apply the checked-in database migration:
   - `npm run db:generate`
   - `npm run db:migrate -- --name initial`
5. Start the API and web app in separate terminals: `npm run dev:api` and `npm run dev:web`.
6. Start the AI service in a Python 3.12 environment:
   - `python -m venv apps/ai-service/.venv`
   - `apps/ai-service/.venv/Scripts/python -m pip install -r apps/ai-service/requirements.txt` (Windows)
   - `apps/ai-service/.venv/Scripts/python -m uvicorn app.main:app --app-dir apps/ai-service --reload --port 8000`

The API is at `http://localhost:3000`; Swagger is at `/api/docs`; web is at `http://localhost:5173`; AI health is at `http://localhost:8000/health`.

Alternatively, after creating `.env`, use `docker compose up --build`. Run Prisma migration once the database is healthy using the command above.

## Current functionality and limits

- Register and sign in via `/api/v1/auth/register` and `/api/v1/auth/login`; access JWTs are short-lived. Refresh/logout/session management is not implemented yet.
- AI ingestion and question answering require direct calls to the internal AI service and an existing `Document` row. The API does not yet expose upload, conversation, or chat proxy endpoints.
- The UI provides a responsive workspace shell and authentication screens. It clearly marks document/chat interactions that are not integrated yet.
- The RAG service filters vector matches by user and completed document, and asks the model to treat retrieved text as untrusted evidence. This is a prototype, not a security certification or production SLA.
- Compose currently provisions application containers and local dependencies. Migrations, MinIO bucket provisioning, worker queues, observability and deployment pipelines are not yet automated.

See [Project status](docs/PROJECT_STATUS.md), [development guide](docs/DEVELOPMENT_GUIDE.md), [architecture](docs/SYSTEM_ARCHITECTURE.md), and [security guide](docs/SECURITY_GUIDE.md).
