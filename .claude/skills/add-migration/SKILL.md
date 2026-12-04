---
name: add-migration
description: Scaffold and run a Sequelize migration for tududi that adds or removes a column on an existing table, using the repo's safeAddColumns/safeRemoveColumn helpers. Use when adding a field to a model (e.g. a new Task column) and you need the matching schema migration created, applied, and verified.
---

# add-migration — tududi Sequelize migrations

Adds a reversible migration that alters an existing table, then applies and verifies it.

## Conventions (how tududi does migrations)

- Migrations live in `backend/migrations/` (the `.sequelizerc` points `migrations-path` there). `backend/migrations/archive/` holds already-run historical migrations — do not add new files there.
- Use the repo helpers from `backend/utils/migration-utils.js`: `safeAddColumns(queryInterface, table, columns[])` and `safeRemoveColumn(queryInterface, table, column)`. They are idempotent and safe to re-run.
- Migrations define **schema only**. Value validation (`isIn`, `min`, `max`) stays in the model, not the migration.
- File name: `<YYYYMMDDHHMMSS>-<verb>-<field>-to-<table>.js`, e.g. `20261205120000-add-size-to-tasks.js`.
- Reference template: `backend/migrations/archive/20260924000001-add-estimated-minutes-to-tasks.js`.

## Steps

1. **Generate the timestamp** (do not hard-code a guessed one):
   ```bash
   date +%Y%m%d%H%M%S
   ```
   Or use the repo scaffolder: `npm run migration:create -- <name>` and then edit the generated file to use the safe helpers.

2. **Write the file** at `backend/migrations/<timestamp>-add-<field>-to-<table>.js`:
   ```js
   'use strict';
   const {
       safeAddColumns,
       safeRemoveColumn,
   } = require('../utils/migration-utils');

   module.exports = {
       async up(queryInterface, Sequelize) {
           await safeAddColumns(queryInterface, '<table>', [
               {
                   name: '<field>',
                   definition: {
                       type: Sequelize.<TYPE>,
                       allowNull: true,
                   },
               },
           ]);
       },
       async down(queryInterface) {
           await safeRemoveColumn(queryInterface, '<table>', '<field>');
       },
   };
   ```
   Choose `Sequelize.STRING` for short label enums (store the label directly), `Sequelize.INTEGER` for numeric/indexed enums. Keep `allowNull: true` for optional fields; add `defaultValue` only if a non-null default is required.

3. **Apply it** against the dev database:
   ```bash
   DATABASE_URL="$DATABASE_URL" npm run db:migrate
   ```
   (The dev DB runs via `docker compose -f docker-compose.dev.yml up -d db`; `DATABASE_URL=postgres://tududi:tududi@localhost:5432/tududi_dev`.)

4. **Verify** the migration is recorded and the column exists:
   ```bash
   npm run migration:status
   docker exec tududi-dev-db psql -U tududi -d tududi_dev -c "\d+ <table>" | grep <field>
   ```

5. **Confirm it reverses** (optional but recommended before committing):
   ```bash
   npm run migration:undo && npm run migration:status
   npm run db:migrate   # re-apply
   ```

## Guardrails

- Never edit an already-applied archived migration to change schema — add a new migration.
- Never drop or rename a column carrying production data without an explicit, reviewed plan.
- Keep `up` and `down` symmetric so the change is reversible.
