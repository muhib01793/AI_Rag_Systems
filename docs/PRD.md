# Product requirements

## Goal
Help an authenticated user find answers in uploaded PDF and TXT sources and verify those answers through citations.

## Intended users
Knowledge workers and small teams who need a private document workspace. Multi-tenant team administration and compliance requirements are not implemented.

## Core journey (target)
Register → upload documents → wait for ingestion → ask a question → review evidence and cited sources → retain conversation history.

## MVP acceptance targets
- Users cannot retrieve another user's documents or chunks.
- PDF/TXT ingestion reports a visible processing outcome.
- Answers rely on retrieved excerpts and identify source document/page.
- Missing evidence is reported rather than invented.
- Services run locally with documented environment configuration.

Only registration/login and internal AI ingestion/retrieval are implemented so far. The complete acceptance journey remains open.
