# Contributing

Contributions should be small, tested, and documented in the relevant guide. Use a descriptive branch such as `feature/...`, `fix/...`, or `docs/...`; open a pull request rather than pushing directly to `main`.

Before submitting:

1. Keep secrets and `.env` files out of the diff.
2. Run `npm run build` and the focused test command for changed services.
3. Update documentation so it describes actual behavior, not planned behavior.
4. Include migration changes with database model changes.
5. Explain any security-sensitive assumptions and test failure paths.

The project is under active development; review [Project status](docs/PROJECT_STATUS.md) before relying on an unfinished capability.
