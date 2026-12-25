# Security guide

See root [SECURITY.md](../SECURITY.md) for reporting and the current gap list. Core rules: keep Gemini and internal keys server-side; authenticate/authorize every resource request; derive owner identity from a verified principal, never a request parameter; constrain uploads; use parameterized SQL; redact credentials and document contents from logs; rotate secrets; apply rate limits; and test cross-user isolation.

The current internal AI service does not independently authenticate users. Network-isolate it and expose it only to trusted backend callers. Do not use real confidential documents with this prototype.
