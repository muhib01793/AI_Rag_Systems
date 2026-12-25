# Server-sent events

The requested public chat stream contract (`message_start`, `token`, `citation`, `message_complete`, `error`) is not implemented yet. Do not treat the current internal JSON ask endpoint as streaming. The planned stream should be authenticated by NestJS, persist a single canonical assistant message, emit structured events, stop generation on client disconnect, and never expose internal service credentials.
