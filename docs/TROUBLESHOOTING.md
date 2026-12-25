# Troubleshooting

- **API exits during startup:** provide `JWT_ACCESS_SECRET` with at least 32 characters and check database connectivity.
- **Prisma cannot connect:** confirm `DATABASE_URL`, start PostgreSQL, generate Prisma Client, and apply migrations.
- **pgvector type missing:** verify `infrastructure/postgres/init.sql` was applied or run `CREATE EXTENSION vector;` with a privileged migration role.
- **AI returns 503:** configure `GEMINI_API_KEY` and restart the service.
- **AI returns 401:** API caller and AI service must use the same `AI_SERVICE_KEY`.
- **Ingestion finds no text:** image-only PDFs need OCR, which is not included.
- **Web cannot reach API:** confirm API is on port 3000 and set the public `VITE_API_URL` at build time.
- **Embedding dimension error:** verify model output dimension matches the `vector(3072)` column; re-embedding may be needed after a model change.
