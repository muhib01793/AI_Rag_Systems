# Entity relationship diagram

```text
User 1 ── * RefreshToken
User 1 ── * Document 1 ── * DocumentChunk
User 1 ── * Conversation 1 ── * Message
```

Every document and conversation belongs to a user. Chunks retain both `userId` and `documentId` so retrieval can apply owner filters directly. The AI service additionally joins the document and verifies its owner and completed status.
