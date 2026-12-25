# Operations runbook

Local checks: `docker compose ps`, API `GET /health`, and AI `GET /health`. Inspect service logs with `docker compose logs api ai-service postgres`. A missing `GEMINI_API_KEY` returns 503 for model features; a missing/incorrect AI service key returns 401. Check PostgreSQL connectivity and pgvector extension initialization before investigating retrieval.

No production alerting, structured trace correlation, queue dashboard, or incident escalation policy is configured.
