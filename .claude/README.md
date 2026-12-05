# Agentic SDLC Workflow — tududi fork

This `.claude/` directory is the semi-autonomous agentic development framework used to implement the **task size (S / M / L / XL)** feature in this fork. It is a deliverable in its own right: the feature is produced *by* this workflow, not hand-written around it.

**Model:** semi-autonomous — a human approves each phase; agents do the work within the rules and hooks below.

## Layout

```
.claude/
├── agents/            role-based agents, each owning a slice of the SDLC
│   ├── backend-architect.md     schema, model, migrations, module wiring, backend tests
│   ├── frontend-architect.md    Task entity, service layer, UI controls, cross-view sync
│   ├── quality-engineer.md      test strategy, AC→test mapping, running the suites
│   └── security-engineer.md     authz / validation / data-exposure review (read-focused)
├── skills/            reusable, parameterized capabilities
│   ├── add-migration/SKILL.md   scaffold + apply + verify a Sequelize migration
│   ├── run-tests/SKILL.md       scoped or full lint / typecheck / jest / RTL / e2e gates
│   └── sync-feature/SKILL.md    end-to-end consistency + two-view sync check for a field
├── rules/             always-on guidelines
│   ├── coding.md                style, naming, completeness, scope, honesty
│   ├── architecture.md          backend pipeline, data model, frontend state rules
│   └── security.md              authorization, validation, data handling, audit
├── hooks/             lifecycle automation
│   ├── block-dangerous-git.sh   PreToolUse(Bash): deny force-push/reset --hard/clean -f/…
│   └── format-lint-changed.sh   PostToolUse(Edit|Write): auto prettier + eslint --fix
└── settings.json      wires the hooks to tool events
```

## How a phase runs

1. The orchestrator loads the relevant **rules** (coding + architecture + security) as the always-on contract.
2. Work is delegated to the owning **agent(s)** for the phase:
   - Backend field + migration → `backend-architect`
   - Permission payload flag → `backend-architect` (+ `security-engineer` review)
   - UI control + both views → `frontend-architect`
   - Verification → `quality-engineer`
   - Pre-merge review → `security-engineer`
3. Agents use **skills** for repeatable steps (`add-migration`, `run-tests`, `sync-feature`).
4. **Hooks** fire automatically throughout: every file edit is formatted + lint-fixed; destructive git is blocked.
5. The phase ends at a **human checkpoint** — results reported with evidence (test output), then approval to proceed.

## Phase map (task-size feature)

| Phase | Owner | Output |
|-------|-------|--------|
| 1 — Framework | (this directory) | agents + skills + hooks + rules |
| 2 — Backend field | backend-architect | migration, model, builders, parser, audit; backend tests green |
| 3 — Permission flag | backend-architect + security-engineer | `can_edit` on payload; `ro`→403 verified |
| 4 — Frontend | frontend-architect | `SizeDropdown`, entity type, mounted in list + details, in sync |
| 5 — Verify & submit | quality-engineer + security-engineer | AC→test table, full suite, PR |

## Enforcement notes

- Hooks are configured in `settings.json` and run from `$CLAUDE_PROJECT_DIR`. They require `node` and the repo's local `prettier`/`eslint` (already in `devDependencies`).
- Agents are instructed never to skip tests, weaken auth guards, or leave stubs — the rules make this explicit and the security-engineer reviews for it.
