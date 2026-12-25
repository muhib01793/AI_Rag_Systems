# Implementation Roadmap — AI Knowledge Assistant (Northstar)

**Last Updated:** 2026-12-25  
**Current Phase:** Phase 1 (Audit & Roadmap) → Phase 2 (Schema & Bug Fixes)  

---

## Milestone 1: Audit & Roadmap (COMPLETE)
- [x] Inspect Git repository, remote, branches, and commit history
- [x] Audit all frontend, backend, AI service, database, Docker, CI, and doc files
- [x] Publish `docs/PROJECT_AUDIT.md`
- [x] Publish `docs/IMPLEMENTATION_ROADMAP.md` and update `docs/PROJECT_STATUS.md`

## Milestone 2: Critical Fixes & Database Schema Completion
- [ ] Fix pgvector HNSW dimension issue (`vector(1536)` with `output_dimensionality=1536`)
- [ ] Add Prisma models: `PasswordResetToken`, `Collection`, `CollectionDocument`, `IngestionJob`, `AuditLog`, `UsageRecord`
- [ ] Add new Prisma migration (`20261225010000_enterprise_schema`)
- [ ] Fix AI service `NameError` (`_client()`) and timing-safe `hmac.compare_digest` check

## Milestone 3: Backend Enterprise API (`apps/api`)
- [ ] `AuthModule`: JWT `AuthGuard`, refresh token rotation, logout, forgot/reset password, `/me` profile, active sessions list/revoke, `@nestjs/throttler` rate limiting
- [ ] `StorageModule`: MinIO/S3 client (`@aws-sdk/client-s3`), bucket auto-init, upload, stream download, delete
- [ ] `QueueModule`: BullMQ + Redis (`bullmq`, `ioredis`) document ingestion queue and worker
- [ ] `DocumentsModule`: PDF/TXT upload with magic-byte validation & 20 MiB limit, search/filter/sort/paginate, preview, download, delete, retry failed ingestion
- [ ] `CollectionsModule`: CRUD collections, add/remove documents, ownership enforcement
- [ ] `ConversationsModule` & `MessagesModule`: CRUD conversations, rename, delete, message history
- [ ] `ChatModule`: SSE streaming endpoint (`/api/v1/chat/stream`) emitting `message_start`, `token`, `citation`, `message_complete`, `error`, plus regenerate
- [ ] `DashboardModule` & `UsageModule`: Real database-driven stats, recent activity, token/document usage

## Milestone 4: AI & RAG Service (`apps/ai-service`)
- [ ] Modularize AI service (`config.py`, `gemini.py`, `extraction.py`, `retrieval.py`, `main.py`)
- [ ] Support `output_dimensionality=1536` for `gemini-embedding-001`
- [ ] Add relevance score threshold & collection filtering to pgvector retrieval
- [ ] Add SSE streaming endpoint `/internal/v1/ask/stream`
- [ ] Add retry/backoff for Gemini rate limits/timeouts & prompt-injection-hardened grounding
- [ ] Validate `[Source N]` citations against retrieved chunks

## Milestone 5: Enterprise Frontend (`apps/web`)
- [ ] React Router + TanStack Query + Zustand auth/theme store
- [ ] Pages: Landing, Login, Register, Forgot/Reset Password, Dashboard, Documents (drag-and-drop upload, search/filter/sort/paginate, preview, retry), Document Details, Collections, Chat Workspace (SSE streaming, stop/regenerate/copy, citation drawer/preview), Conversation History, Profile, Settings (light/dark mode), Usage Dashboard
- [ ] Accessible components, skeleton loaders, toast notifications, empty/error states

## Milestone 6: Testing & Security Hardening
- [ ] Backend Jest unit & integration tests (Auth, Documents, Collections, Conversations, Chat)
- [ ] AI service Pytest tests (chunking, extraction, retrieval, grounding, auth)
- [ ] Frontend Vitest + React Testing Library component tests
- [ ] Security review & fixes

## Milestone 7: Docker, CI/CD & Documentation
- [ ] Update `docker-compose.yml` (auto-migrate, MinIO bucket setup, full env vars)
- [ ] Update `.github/workflows/ci.yml` (run API, Web, AI tests + builds)
- [ ] Update all `docs/*.md`, `README.md`, `.env.example` to match actual implementation
