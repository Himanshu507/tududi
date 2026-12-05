# Security Rules — tududi

Non-negotiable boundaries. The security-engineer agent reviews against these; every agent must uphold them.

## Authorization

- **Authorization is server-side and per-request.** Access is resolved via `hasAccess(level, resourceType, getResourceUid)` (`backend/middleware/authorize.js`) on the ladder `none(0) < ro(1) < rw(2) < admin(3)`. Task access: owner → `rw`, assignee → `rw`, else inherit the parent Project's share level; a direct share can only raise it. Admins are scoped like normal users.
- **Every mutation requires the correct guard.** Task writes (`PATCH`/`DELETE /task/:uid`) sit behind `requireTaskWriteAccess` (`rw`); reads behind `requireTaskReadAccess` (`ro`). Any new mutation path must apply the resource-appropriate `rw` guard. Never add a write route without it.
- **A `ro` (view-only) user must never be able to mutate.** Changing any task field — including a new one like `size` — must be rejected with `403` for a read-only user, enforced by the route guard, not by the client.

## Enforcement vs. display

- Client-side gating (`disabled` controls, a `can_edit` flag) is **UX only**. The server must independently reject unauthorized writes. Never let a client flag be the only line of defense.
- A `can_edit` / `access_level` flag placed on a payload must reflect the **current** requesting user's access, and must not be computed in a way that leaks or caches another user's level.

## Input validation

- **Never trust the client.** Validate every new field server-side: allowed value set (`isIn`), numeric bounds (`min`/`max`), length, type — at the model layer, reinforced by the parser. A free-form string column with no constraint on an enum-like field is a defect.
- Normalize and reject bad input in `core/parsers.js`; do not persist unvalidated `req.body` values.

## Data handling

- Serializers spread `toJSON()`, so a new column is exposed by default. Confirm no sensitive data rides along into responses when adding columns.
- Use Sequelize parameterized queries; never build SQL by string concatenation from user input.
- Never log secrets, tokens, session identifiers, or encryption keys. Never commit credentials, `.env` values, or keys.

## Audit

- Security-relevant field changes are recorded as task events via `backend/modules/tasks/utils/logging.js` (`captureOldValues` + the `fields` array). Add new editable fields to the audit list.

## When in doubt

- Prefer the more restrictive option and flag it for review. Do not weaken an existing guard to make a feature work — change the feature.
