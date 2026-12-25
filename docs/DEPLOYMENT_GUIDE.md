# Deployment guide

No production deployment target is certified. The Dockerfiles and Compose file are local development scaffolding only. Before deployment, build a reviewed image, use a managed/secured PostgreSQL and Redis service, provision private object storage, set TLS and strict network policies, rotate secrets, configure migrations and rollback, add health/readiness probes, backups, logs/metrics/alerts, limits and egress controls, and complete a security/privacy review.

Do not expose FastAPI's `/internal` endpoints publicly. Do not deploy with the local example credentials or placeholder JWT/service keys.
