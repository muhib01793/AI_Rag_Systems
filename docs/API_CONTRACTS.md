# API contracts

## Authentication
Register accepts `{ "email": "person@example.com", "password": "at-least-12-characters", "name": "Person" }`. Login accepts email and password. Successful responses contain a public user object and `accessToken`. Never log request passwords or token values.

## Internal AI
Ask accepts `user_id`, `question` (maximum 8000 chars), and optional `top_k` (1–12). Response contains `answer` and citations with document ID, name, optional page, and bounded snippet. Ingestion uses multipart `file`, a document ID path, and caller-supplied owner ID. A production API contract must not accept an untrusted owner ID from a browser.
