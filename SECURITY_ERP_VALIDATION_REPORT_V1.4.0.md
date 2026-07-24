# Security ERP v1.4.0 — Validation Report

## Static source validation

- 160 TypeScript/TSX files parsed successfully using the TypeScript transpiler.
- 13 JSON files parsed successfully without UTF-8 BOM.
- All relative imports resolved.
- 885 Arabic UI literals have complete English translation coverage.
- 687 Arabic translation keys are unique.
- 18 sidebar links have matching React routes.
- Required responsive RTL/LTR sidebar rules are present.

## Design-system checks

- All page tables use the reusable `DataTable` component.
- No page contains a native `date`, `datetime-local`, or raw file input.
- All page dropdowns use the reusable `AppSelect` component.
- The global footer is mounted in `AdminLayout`.
- Semantic status colors are centralized in `StatusBadge` and CSS tokens.
- Empty states, pagination, loading rows and end-of-record messages are centralized.
- Dashboard and Reports include zero/no-data chart explanations.
- Scheduling includes a visible legend for scheduled, confirmed, completed, and conflict states.
- Service confirmations, evaluations and users include summary metrics above their tables.

## Packaging checks

The distribution excludes:

- `.env` files and generated secrets
- `node_modules`
- build output (`dist`)
- coverage and runtime logs
- local storage data

## Runtime limitation

The packaging environment does not contain the project's installed npm dependency tree, Docker Desktop, PostgreSQL, Redis, MinIO, or Playwright Chromium. Therefore, the final Windows runtime build must be executed with:

```powershell
npm install
npm run check:translations
npm run build
.\VERIFY_WINDOWS.ps1
```

No Prisma schema migration is introduced by v1.4.0.
