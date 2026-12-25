# Environment setup

`.env.example` lists local settings. Create an untracked `.env`, replace `JWT_ACCESS_SECRET`, `AI_SERVICE_KEY`, and MinIO credentials, and configure `GEMINI_API_KEY` only when using model features. Never put secrets in `VITE_*` variables: Vite values are public browser assets. The frontend receives only the public API base URL.

For Compose, service-to-service URLs use container names. For local processes, database, Redis, API, and AI service use localhost ports.
