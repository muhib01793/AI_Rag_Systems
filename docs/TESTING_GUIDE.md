# Testing guide

`npm run build` checks both TypeScript applications. `npm test` invokes the API and web test runners. Python service tests should be run with `pytest` in an isolated environment once test dependencies and a test suite are added. Database integration tests require PostgreSQL with pgvector; Gemini integration tests require explicit credentials and should be isolated from default CI.

Automated behavior coverage is incomplete in this initial foundation. Manual smoke checks: GET `/health` for both services; register/login with the API; check Swagger; configure a test user/document row and exercise internal ingestion and ask endpoints. Do not describe a passing build as full workflow validation.
