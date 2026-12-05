# Architecture Rules — tududi

How code must be structured. These encode tududi's existing conventions; follow them so changes stay idiomatic.

## Backend module pipeline

- Backend features live in `backend/modules/[feature]/`. The flow is **routes.js → core/parsers.js → core/builders.js → repository.js → core/serializers.js**.
- **Routes are thin.** They handle HTTP, authorization middleware, and delegation. Routes must **not** import or call Sequelize models directly — they call the repository.
- **The repository is the only Sequelize boundary.** It is field-agnostic: it forwards arbitrary attribute objects to the model. Do not add per-field logic here.
- **Builders own the field whitelist.** `buildTaskAttributes` (create) and `buildUpdateAttributes` (update) decide which `req.body` fields are persisted, using the guarded `if (body.x !== undefined)` pattern. A new writable field is added in **both** builders or it won't persist.
- **Parsers normalize.** Input-to-stored transforms (label→enum, `"unset"`→`null`) live in `core/parsers.js` and are called from builders.
- **Serializers are field-agnostic.** They spread `toJSON()`; a new column appears in responses for free. Add explicit serializer code only when a field needs reshaping, and be careful not to leak sensitive columns.
- **Model owns validation.** Column constraints (`validate: { isIn / min / max }`, `allowNull`, defaults) live in the model, mirroring `priority`.

## Data model

- Hierarchy: `User → Area → Project → Task → Subtask`; `Tag` is N:M across Tasks/Notes/Projects; `Task` self-references for subtasks (`parent_task_id`) and recurring instances (`recurring_parent_id`). Respect these relationships — don't duplicate ownership or bypass the parent chain.
- Schema changes go through a Sequelize migration using `safeAddColumns`/`safeRemoveColumn` (see the `add-migration` skill). Never alter schema by editing the model alone.
- New Task fields should be independent and optional unless the requirement says otherwise — adding a field must not change the behavior of unrelated fields (e.g. `size` must not touch `priority`).

## Frontend structure

- **No ad-hoc `fetch`.** API access goes through `frontend/utils/[resource]Service.ts`. Mutations use the existing service functions (`updateTask(uid, Partial<Task>)`).
- **State separation:** Zustand for global UI/cache, SWR for server data, local `useState` for component-only state. A mutation updates the shared source so all views re-render; never keep an authoritative copy in one component.
- **The entity type is the contract.** Add fields to `frontend/entities/Task.ts` first; components consume the type.
- **Reuse the design system.** Use existing shared components, Tailwind tokens, Heroicons, and `dark:` classes. Do not introduce a parallel styling approach.
- **i18n:** user-facing strings go through i18next translation keys, not hard-coded literals.

## Change minimality

- Mirror the nearest working feature end-to-end rather than inventing a new pattern. For Task fields the references are `priority` and `estimated_minutes`.
- Touch the fewest layers necessary. If the repository/serializer/route don't need changes for a field, don't change them.
