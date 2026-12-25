# Known issues

- User registration/login issue access tokens, but no JWT guard currently protects resource routes because user-facing resource routes are not built.
- Frontend chat and document views are interface placeholders and do not call the AI or document endpoints.
- Refresh-token rotation, account recovery, logout, rate limiting, and session revocation are absent.
- Ingestion is synchronous, does not upload to MinIO, has no BullMQ retries/idempotency, and requires a document row created separately.
- AI retrieval accepts caller-provided `user_id`; it depends on a trusted API caller and must remain network-private.
- Citation metadata accompanies source excerpts, but model-generated `[Source N]` labels are not parsed/validated.
- Migration is not generated/applied automatically by Compose.
- Docker, migrations, and complete end-to-end workflows have not yet been validated.
