# Project Audit Report — AI Knowledge Assistant (Northstar)

**Audit Date:** 2026-12-25  
**Repository:** `https://github.com/muhib01793/AI_Rag_Systems.git`  
**Branch:** `main` (HEAD: `b97153a`, `AI Rag Based System`)  
**Auditor:** Principal Software Architect / Engineering Lead  

---

## 1. Executive Summary

The repository is an early-stage foundation ("Northstar — AI Knowledge Assistant") containing a NestJS API (`apps/api`), a React + Vite frontend (`apps/web`), a FastAPI AI service (`apps/ai-service`), a PostgreSQL/pgvector Prisma schema and initial SQL migration, Docker Compose scaffolding, a minimal GitHub Actions CI workflow, and 31 documentation files in `docs/`.

While the repository builds cleanly (`npm run build` passes) and has a clean, responsive UI shell for login/register and chat layout, **most core enterprise features are not yet implemented or are only prototypes**. Several critical bugs exist in the AI service and database migration that would fail at runtime.

---

## 2. Existing Repository Structure & Git State

- **Remote `origin`:** `https://github.com/muhib01793/AI_Rag_Systems.git`
- **Branches:** `main` (tracking `origin/main`), `feature/platform-foundation` (at `b97153a`)
- **Commit History:** 1 commit (`b97153a AI Rag Based System`)
- **Working Tree:** Clean at start of audit
- **Workspaces:**
  - `apps/api`: NestJS 11, Prisma 6.12.0, Argon2, `@nestjs/jwt`, Swagger
  - `apps/web`: React 18.3, Vite 6.1, Tailwind CSS 4, Lucide Icons, React Router/TanStack Query/React Hook Form/Zod/Zustand installed in `package.json` (not yet used in `App.tsx`)
  - `apps/ai-service`: FastAPI 0.115.12, `google-genai` 1.11.0, `psycopg` 3.3.11, `pypdf` 5.4.0
  - `infrastructure/postgres/init.sql`: `CREATE EXTENSION IF NOT EXISTS vector;`

---

## 3. Feature & Component Audit

| Area | Status | Evidence & Findings |
|---|---|---|
| Workspace & Monorepo Scaffolding | COMPLETE | `package.json` workspaces (`apps/api`, `apps/web`), TypeScript configs, Vite, NestJS CLI all configured and building. |
| Auth: Registration & Login | PARTIALLY COMPLETE | `apps/api/src/auth.controller.ts` & `auth.service.ts` implement `/api/v1/auth/register` and `/api/v1/auth/login` with Argon2id hashing and short-lived access JWTs. |
| Auth: Refresh Tokens, Logout, Reset Password, Profile, Sessions | NOT STARTED | `RefreshToken` table exists in `schema.prisma`, but no endpoints, JWT auth guard, refresh rotation, logout, forgot/reset password, or `/me` profile endpoints exist. |
| Database Schema & Migrations | BROKEN | `schema.prisma` has `User`, `RefreshToken`, `Document`, `DocumentChunk`, `Conversation`, `Message`. Missing `Collection`, `CollectionDocument`, `IngestionJob`, `AuditLog`, `UsageRecord`, `PasswordResetToken`. **Critical Bug:** `migration.sql` creates an `hnsw` index on `vector(3072)` — pgvector limits `hnsw` on `vector` to 2000 dimensions (must use `halfvec(3072)` or 1536/768 dimensions). |
| Document Management API | NOT STARTED | No `DocumentsModule`, no upload endpoint, no MinIO/S3 integration, no search/filter/pagination, no download/preview/delete/retry endpoints. |
| Collections API | NOT STARTED | No `Collection` model or endpoints. |
| Background Ingestion (BullMQ + Redis) | NOT STARTED | Redis is in `docker-compose.yml`, but `bullmq` / `ioredis` are not installed and no worker/queue exists. |
| AI Service: Ingestion | BROKEN | `apps/ai-service/app/main.py` `/internal/v1/documents/{document_id}/ingest` has a `NameError` on line 123 (`client.models.embed_content` instead of `_client().models.embed_content`). Also lacks MinIO integration, retry/backoff, and status failure updates. |
| AI Service: RAG & Gemini Integration | PARTIALLY COMPLETE | `/internal/v1/ask` embeds query, queries `DocumentChunk` with `userId` filter and `COMPLETED` status, calls `gemini-3.8-flash`. Missing relevance threshold, streaming SSE endpoint, citation validation, retry/rate-limit handling, and model fallback/config validation. |
| Chat & SSE Streaming API | NOT STARTED | No `ConversationsModule`, `MessagesModule`, or `ChatModule` in NestJS; no SSE proxy (`message_start`, `token`, `citation`, `message_complete`, `error`). |
| Dashboard & Usage Analytics API | NOT STARTED | No `/api/v1/dashboard` or `/api/v1/usage` endpoints. |
| Frontend: Auth UI | PARTIALLY COMPLETE | `apps/web/src/App.tsx` has polished login/register UI connected to `/api/v1/auth/*`. Missing forgot/reset password, token refresh, and React Router routes. |
| Frontend: Workspace, Dashboard, Docs, Collections, Chat, Settings | NOT STARTED | `App.tsx` renders a static sidebar and placeholder chat/workspace views; `ask()` returns a hardcoded placeholder string. No routing, no TanStack Query hooks, no document upload/preview, no SSE streaming, no dark mode toggle. |
| Security & Rate Limiting | NEEDS IMPROVEMENT | Helmet, CORS, and `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) are enabled. Missing `@nestjs/throttler`, JWT `AuthGuard`, ownership guards, file magic-byte validation, internal service timing-safe key comparison, and error sanitization. |
| Tests (API, Web, AI) | PARTIALLY COMPLETE | `apps/api`: 1 spec (`auth.service.spec.ts`, 3 tests passing). `apps/web`: 0 test files. `apps/ai-service`: 1 test file (`test_chunking.py`, 2 tests passing when `PYTHONPATH=apps/ai-service`). |
| Docker & CI/CD | NEEDS IMPROVEMENT | `docker-compose.yml` defines postgres, redis, minio, ai-service, api, web, but lacks automated Prisma migration step, MinIO bucket init, and `S3_*` / `REDIS_URL` env vars on `api`. `.github/workflows/ci.yml` only runs `npm run build` and `compileall` (does not run tests). |

---

## 4. Build & Test Verification Results (Baseline)

- `npm run db:generate`: **PASS** (Prisma Client v6.12.0 generated)
- `npm run build`: **PASS** (`nest build` + `tsc -b && vite build`)
- `npm test` (`apps/api`): **PASS** (1 suite, 3 tests in `auth.service.spec.ts`)
- `npm test` (`apps/web`): **PASS** (0 test files, `--passWithNoTests`)
- `pytest apps/ai-service/tests` (with `PYTHONPATH=apps/ai-service`): **PASS** (2 tests in `test_chunking.py`)
- Docker Compose: **Not running** in current environment (`docker ps` failed to connect to Docker engine).
- `.env` / `GEMINI_API_KEY`: **Not present** locally (only `.env.example` exists).

---

## 5. Critical Bugs & Security Issues Found

1. **AI Service `NameError` (`apps/ai-service/app/main.py:123`):** `client.models.embed_content(...)` references undefined `client` instead of `_client()`.
2. **pgvector HNSW Dimension Limit (`apps/api/prisma/migrations/20261225000000_initial/migration.sql:74`):** `CREATE INDEX ... USING hnsw ("embedding" vector_cosine_ops)` on `vector(3072)` fails in PostgreSQL pgvector because `hnsw` on `vector` supports max 2000 dimensions. Must use `halfvec(3072)` with `halfvec_cosine_ops` (pgvector >= 0.7.0) or `output_dimensionality=1536` on `vector(1536)`. Using `vector(1536)` with `output_dimensionality=1536` is universally compatible and fast.
3. **Timing Attack on `X-AI-Service-Key` (`apps/ai-service/app/main.py:28`):** Uses `value != expected` instead of `hmac.compare_digest`.
4. **No Rate Limiting or Auth Guards (`apps/api`):** Auth endpoints have no throttling against brute-force attacks.
5. **No Refresh Token / Session Revocation:** Access tokens cannot be revoked or refreshed.

---

## 6. Prioritized Completion Plan

1. **Phase 1 (Complete):** Audit & Roadmap documentation.
2. **Phase 2:** Fix pgvector dimension/index bug, fix AI service `NameError` & timing-safe auth, add missing Prisma models (`Collection`, `CollectionDocument`, `IngestionJob`, `AuditLog`, `UsageRecord`, `PasswordResetToken`), and create migration.
3. **Phase 3:** Implement NestJS `AuthModule` (JWT guard, refresh rotation, logout, forgot/reset password, profile, sessions), `ThrottlerModule`, `StorageModule` (MinIO/S3), `DocumentsModule` (upload, list/search/filter/sort/paginate, preview, download, delete, retry), `CollectionsModule`, `QueueModule` (BullMQ), `ConversationsModule`, `ChatModule` (SSE streaming), `DashboardModule`, `UsageModule`.
4. **Phase 4:** Complete FastAPI AI service (MinIO/file ingestion, 1536-dim embeddings, pgvector threshold retrieval, streaming SSE `/internal/v1/ask/stream`, citation validation, retry/rate-limit handling, unit tests).
5. **Phase 5:** Build full React + Vite + Tailwind + shadcn-style enterprise UI (Landing, Auth + Forgot/Reset Password, Dashboard, Documents + Upload + Preview + Details, Collections, Chat Workspace with SSE & Citations, History, Profile, Settings, Usage, Dark Mode).
6. **Phase 6:** Add comprehensive unit/component/integration tests across API, AI service, and Web, plus security hardening.
7. **Phase 7:** Update Docker Compose (auto-migrate, MinIO bucket init, full env wiring), CI/CD, and all `docs/` documentation.
