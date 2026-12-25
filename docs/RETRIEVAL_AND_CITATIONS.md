# Retrieval and citations

The AI service uses cosine distance (`<=>`) to rank vectors after filtering by the supplied owner ID and completed document state. It returns document ID/name, page number when available, and a bounded evidence snippet. The prompt requests `[Source N]` labels and directs the model to state when support is missing.

Citation labels are not yet parsed or verified against the returned citation set, and no UI citation panel exists. Add a retrieval threshold, duplicate-source handling, evidence-based label validation, and adversarial tests before relying on answers.
