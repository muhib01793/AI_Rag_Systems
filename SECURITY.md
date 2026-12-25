# Security Policy

## Reporting a vulnerability

Do not disclose vulnerabilities publicly or include secrets in issues. Contact the repository owner privately through GitHub's security advisory feature.

## Security status

This repository is an early development foundation and has not undergone an independent security review. Do not use it to store sensitive or regulated data.

Implemented safeguards include Argon2id password hashing, DTO validation, short-lived JWT access tokens, Helmet headers, API-side secret configuration, internal AI service key checks, file type/size checks in the AI ingestion endpoint, and user-scoped retrieval queries.

Known gaps include missing JWT authorization guards on resource routes (resource routes are not implemented), refresh token rotation, password recovery, broad rate limiting, robust upload malware scanning, ownership enforcement in an end-user upload flow, secure secret rotation, audit log coverage, and a production threat model. The AI service currently accepts the user ID in its internal request body; callers must be authenticated and trusted. Do not expose it directly to the public internet.

Never commit `.env` files, API keys, passwords, production data, or user documents.
