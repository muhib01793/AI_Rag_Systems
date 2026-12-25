# Docker guide

`docker-compose.yml` provisions PostgreSQL 16 with pgvector, Redis 7, MinIO, FastAPI, NestJS and an Nginx-hosted Vite build. Run `docker compose up --build` after preparing `.env`; stop with `docker compose down` (persistent data remains in named volumes). `docker compose down -v` deletes local database and object-store data and should be used only when intentionally resetting the development environment.

The current Compose setup is a development convenience, not a hardened production deployment. Schema migration is an explicit step; MinIO bucket creation is not automated.
