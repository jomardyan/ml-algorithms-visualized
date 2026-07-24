# Contributing

Contributions are welcome.

## Contribution ideas

- Add tooltips that explain individual data points and model decisions.
- Add accessibility descriptions for every visualization state.
- Add new modules for retrieval-augmented generation, optimizers, graph algorithms, and ensemble voting.
- Add Polish or Armenian language support.
- Add unit tests for mathematical helper functions.
- Add downloadable PNG or SVG snapshots.

## Development rules

- Keep the project dependency-free unless a dependency provides clear educational value.
- Use deterministic sample data so visual behavior remains reproducible.
- Explain simplified mathematics clearly in code comments.
- Preserve responsive behavior on desktop and mobile screens.
- Keep every surface readable in both light and dark themes.
- Run `python tests/smoke_test.py` before opening a pull request.
- On Windows with Edge installed, also run `python tests/browser_smoke.py`.
