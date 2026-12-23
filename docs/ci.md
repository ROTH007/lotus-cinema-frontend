# CI

The workflow is `.github/workflows/frontend-ci.yml` (lint, tests, build, dependency audit). The rules the workflows follow (isolated databases, least privilege, pinned actions, the dependency gate) are described in the backend repository: `docs/ci.md`. The lint baseline is in [lint-baseline.md](lint-baseline.md).

Run locally: `npm ci && npm run lint && npm test && npm run build && npm run audit:gate`.
