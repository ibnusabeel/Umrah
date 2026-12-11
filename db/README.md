# db/ — persisted-state migrations (this project has no SQL and no database)

`data/*.json` is build-time content; its "migration" is a rebuild (see `.company/work/umrah-buddy/DATA-MODEL.md` §7.1).

This directory exists only for the **runtime** `localStorage` migrations of `ub.progress.v1`, `ub.prefs.v1` and `ub.prep.v1` (DATA-MODEL.md §4.5 and §7.2). Policy in one line: **progress is salvaged and never silently lost; prefs and prep are sacrificial and reset to defaults on any error; version mismatch never blocks the app.**

Planned files (owned by DBA, implemented with Dev T-006):

- `persist-migrations.ts` — one pure function per (key, fromV → toV), each unit-tested against a fixture of the old payload.
- (no seed files — `data/*.json` fixtures are created by Dev T-005 with `__DRAFT__` placeholders and filled by T-014)
