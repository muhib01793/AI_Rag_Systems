# CI/CD guide

GitHub Actions workflow runs JavaScript dependency installation and frontend/backend builds on pushes and pull requests. It does not yet run database integration, Gemini tests, Python dependency scans, container builds, deployment, or migration checks. Treat green CI as a compile check, not an end-to-end quality signal.
