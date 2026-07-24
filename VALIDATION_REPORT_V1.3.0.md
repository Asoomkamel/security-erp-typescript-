# Security ERP TypeScript v1.3.0 — Validation Report

## Scope

This validation covers the source package prepared from v1.2.0 with functional actions, global tooltips and official printing.

## Static checks completed

- 151 TypeScript and TSX files parsed with the TypeScript compiler parser.
- No TypeScript/TSX syntax diagnostics were found.
- All package JSON files parsed successfully.
- All relative TypeScript imports resolve to existing project files.
- No visible `button` outside a form remains without an `onClick` handler.
- Submit buttons inside forms remain connected to their form handlers.
- The global tooltip provider is registered in the React root.
- PDF renderer coverage was verified for:
  - quotation;
  - contract;
  - contract amendment;
  - sales invoice;
  - purchase invoice;
  - service confirmation;
  - settlement;
  - payment receipt.
- No `.env`, database volume, user credentials, `node_modules`, build output or log files are included in the release archive.

## Functional changes reviewed

- Contract creation and detail view.
- Invoice creation, detail view and payment recording.
- Quotation detail, revision and conversion to contract.
- Client detail and editing.
- Worker detail and editing.
- Dashboard navigation buttons.
- Notification button feedback.
- PDF preview, print and download controls.
- Printable reports.

## Runtime checks required on Windows

The packaging environment does not provide Docker Desktop, PostgreSQL, Redis, MinIO or the project's npm dependency tree. Run these commands on the target Windows computer:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\CHECK_WINDOWS.ps1
.\INSTALL_WINDOWS.ps1
.\VERIFY_WINDOWS.ps1
.\RUN_WINDOWS.ps1
```

Verify PDF generation after Redis and Playwright Chromium are running.
