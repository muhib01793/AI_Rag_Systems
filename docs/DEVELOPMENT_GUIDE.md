# Development guide

Use Node.js 22+, npm, Python 3.12, Docker Compose, and PostgreSQL/pgvector. Copy `.env.example` to `.env`, replace local placeholder secrets, start dependencies with `docker compose up -d postgres redis minio`, install with `npm install`, generate Prisma client, and apply a migration. Run NestJS, Vite, and FastAPI in separate terminals as in the root README.

Do not commit generated credentials, local environment files, uploaded files, or build outputs. The API requires a JWT secret of at least 32 characters at startup.
