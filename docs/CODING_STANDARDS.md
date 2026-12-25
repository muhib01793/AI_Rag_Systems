# Coding standards

- Keep web, API, and AI-service responsibilities separate.
- Validate all public input at the API boundary; derive ownership from verified authentication.
- Prefer typed DTOs and explicit error responses; do not log secrets, raw documents, or passwords.
- Keep database changes in Prisma schema plus reviewed migrations.
- Keep service keys server-side; never add secrets to Vite variables.
- Update status documentation when functionality changes; distinguish implemented behavior from roadmap items.
- Add focused tests for security boundaries, failure cases, and changed behavior.
