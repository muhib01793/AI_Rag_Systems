# Gemini integration

The Python service uses the official `google-genai` SDK. Configure `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_EMBEDDING_MODEL` in the server environment only. As checked against Google's [model](https://aistudio.google.com/docs/models) and [embedding](https://aistudio.google.com/docs/embeddings) documentation on 2026-12-24, defaults are `gemini-3.8-flash` (stable text generation) and `gemini-embedding-001` (supported text-only embeddings). `gemini-embedding-2` is the latest multimodal model, but would require validating the task formatting and vector dimensionality before substituting it. Model availability can depend on project, region and API version; re-check before deployment. No API key is included in this repository. Requests fail explicitly when the key is absent.

Embedding vectors currently target 3072 dimensions. Confirm the selected model's returned dimensionality before ingestion; model or dimension changes require a data migration and re-embedding.
