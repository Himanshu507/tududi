# Coding Rules — tududi

Applies to all code written in this repo by any agent.

## Style (enforced by tooling — match it exactly)

- **Formatting:** 4-space indentation, semicolons, single quotes, `es5` trailing commas (`.prettierrc.json`). Run `npm run format:fix` before finishing; do not hand-fight the formatter.
- **Linting:** code must pass `npm run lint` (ESLint 8, TypeScript-ESLint, eslint-plugin-react). Fix lint errors at the source; do not add blanket disables. A scoped `// eslint-disable-next-line <rule>` with a reason is acceptable only when the rule is genuinely wrong for that line.
- **Types:** the production build runs `tsc --noEmit`; it must stay clean. Prefer precise types and the existing entity/union types over `any`.

## Naming

- JS/TS variables and functions: `camelCase`. React components and TS types/interfaces: `PascalCase`. Files follow the directory's existing convention — do not mix.
- Names describe purpose, not type (`updateTaskSize`, not `doStuff`). Match the vocabulary already used in the module.

## Completeness

- Finish what you start. No `TODO` for core behavior, no stub/`throw new Error('not implemented')`, no mock data left in product code. If you open a function, it works as specified.
- No dead code, no commented-out blocks left behind, no debug `console.log` in committed code.

## Scope discipline

- Build only what the task asks. No speculative fields, endpoints, props, config, or abstractions (YAGNI). Prefer the simplest change that satisfies the acceptance criteria and fits existing patterns.
- Reuse existing helpers, components, and patterns before writing new ones. Mirror the closest working analog in the codebase.

## Honesty

- No marketing language in code comments, commit messages, or reports. State trade-offs and unknowns plainly ("untested", "needs validation").
- All claims of "done" must be backed by a run command and its output — not assertion.

## Workspace hygiene

- No temporary files, scratch scripts, or build artifacts committed. Clean up after multi-step work.
- Tests go in the established test directories, never beside source files.
