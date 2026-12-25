# FAQ

### Is this production-ready?
No. It is an early scaffold with missing authorization, upload, queue, storage, session, and operational hardening. See [Project status](PROJECT_STATUS.md).

### Is Gemini required?
Only for embedding and generation operations. Configure the key on the server; health checks and the frontend shell do not need it.

### Does every answer have a verified citation?
No. Evidence snippets are returned by the AI service, but generated source labels are not yet validated and the UI has no citation viewer.

### Can I use scanned PDFs?
Not currently. OCR is not included.
