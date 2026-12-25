# Retrieval-augmented generation

The AI service extracts page text from PDF or UTF-8 text, normalizes whitespace, splits into overlapping bounded chunks, embeds each chunk with the configured Gemini embedding model, and stores vectors in PostgreSQL. At query time it embeds the question, performs cosine-distance ordering with a `userId` filter and completed-document filter, then passes only top-k excerpts to Gemini.

The answer prompt labels excerpts and says to treat their content as untrusted data, answer only from evidence, and say when evidence is insufficient. Citation snippets are returned alongside model source labels. Production must validate citation labels against retrieved references, use score thresholds, batch embedding calls, enforce request/time budgets, and prevent prompt injection with layered controls. Prompt instructions alone are not a security boundary.
