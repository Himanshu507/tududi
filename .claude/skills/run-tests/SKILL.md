---
name: run-tests
description: Run tududi's test and quality gates — backend Jest, frontend Jest/RTL, Playwright E2E, lint, and typecheck — scoped or full, and report pass/fail with the actual output. Use before committing, before marking a phase done, or to verify a specific change.
---

# run-tests — tududi quality gates

Runs the right checks for what changed and reports results honestly. Never skip or disable a failing test to produce a green result — investigate and report instead.

## Prerequisites

- Backend/E2E tests need a reachable PostgreSQL and `DATABASE_URL`. The dev DB: `docker compose -f docker-compose.dev.yml up -d db`, then `DATABASE_URL=postgres://tududi:tududi@localhost:5432/tududi_dev`. The backend test runner creates its own test databases on that server.

## Commands

**Scoped (fast feedback — prefer during implementation):**
```bash
# one backend file
cd backend && cross-env NODE_ENV=test npx jest tests/unit/models/task.test.js
# one frontend file / pattern
npm run frontend:test -- TaskItem
# lint/format a changed area
npm run backend:lint   # or frontend:lint
```

**Full gates (before committing / finishing a phase):**
```bash
npm run lint                 # eslint: frontend + backend
npm run frontend:build       # includes tsc --noEmit (typecheck)
npm run backend:test         # backend Jest
npm run frontend:test        # frontend Jest + RTL
npm run test:ui              # Playwright E2E (headless)
```

## Procedure

1. Decide scope from the diff: backend-only change → backend tests + backend lint + typecheck; frontend-only → frontend tests + frontend lint + `tsc`; cross-cutting or acceptance-level → add E2E.
2. Run format/lint first (`npm run format:fix` then `npm run lint`) so style noise doesn't mask real failures.
3. Run the typecheck (`npm run frontend:build` runs `tsc --noEmit`) — type errors block the build.
4. Run the relevant test suites.
5. Report a concise table: gate → pass/fail. For any failure, include the real error output and the suspected cause. Do not summarize a failure as a pass.

## Guardrails

- A failing test is a signal, not an obstacle. Fix the code or the test's correctness — never `.skip`, `xit`, comment out, or delete to go green.
- Do not lower coverage thresholds or loosen assertions to pass.
- If a suite is flaky, say so explicitly and re-run to characterize it; do not silently ignore.
