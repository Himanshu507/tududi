---
name: sync-feature
description: Verify a task field is consistent end-to-end across tududi — DB column, model, builders, serializer, Task entity type, service layer, and every view that renders it — and that edits in one view stay in sync with the other. Use after adding or changing a task field to catch a layer that was missed.
---

# sync-feature — end-to-end consistency check for a task field

A task field is only "done" when it exists and behaves the same across every layer. This skill checks that a field (e.g. `size`) is wired through all of them and that the two views stay in sync.

## Layer checklist

Run a search for the field name and confirm each expected touch point. Replace `<field>` below.

```bash
# Backend
grep -n "<field>" backend/models/task.js                      # column + validate
ls backend/migrations | grep -i "<field>"                     # migration exists
grep -n "<field>" backend/modules/tasks/core/builders.js      # create + update whitelist
grep -n "<field>" backend/modules/tasks/core/parsers.js       # normalization (if any)
grep -n "<field>" backend/modules/tasks/utils/logging.js      # audit: captureOldValues + fields[]

# Frontend
grep -n "<field>" frontend/entities/Task.ts                   # type contract
grep -rn "<field>" frontend/components/Shared/                 # shared control
grep -rn "<field>" frontend/components/Task/                   # mounted in list row AND details panel
grep -n "<field>" frontend/utils/tasksService.ts              # (usually rides Partial<Task>, no change)
```

Expected result for a Task field that mirrors `priority`/`estimated_minutes`:
- model ✓, migration ✓, builders ✓ (both create and update), audit ✓
- entity type ✓, shared control ✓, **both** the list row and the details panel ✓
- `repository.js` / `serializers.js` / `routes.js` need **no** mention — they are field-agnostic. Their absence from the grep is correct, not a miss.

## Sync behavior check (the "stays in sync across views" criterion)

The list and details views must reflect the same value because both read the shared cache and mutate through `updateTask`. Verify:

1. The change handler in **each** view calls `updateTask(uid, { <field>: value })` (not a bespoke fetch, not a local-only `setState`).
2. The mutation updates the shared Zustand cache and/or triggers an SWR revalidation — not just the local component copy.
3. Manual confirmation on the running app (`:8080`): change the field in the list, open the details panel for the same task, confirm it matches; then change it in details and confirm the list row updates.
4. If there is a read-only requirement, confirm the control renders `disabled` (value still visible) when the task reports the user cannot edit.

## Output

Report a checklist: each layer present/absent (with expected-absent layers noted as OK), plus the result of the two-view sync check. Flag any layer that should have the field but doesn't, and any view that mutates outside the shared service/cache path.
