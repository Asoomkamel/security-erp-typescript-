# Implementation Status — v1.4.0

## Implemented

- TypeScript monorepo and shared contracts.
- React 18, Vite, and Tailwind administration interface.
- NestJS REST API and Swagger.
- PostgreSQL and Prisma business schema.
- Passport authentication with JWT access/refresh cookies.
- CSRF protection, role checks, branch scoping, and audit logging.
- Clients, sites, branches, and users.
- Internal employees and guards, direct external guards, and supplier guards.
- Guard supplier companies and settlements.
- Quotations, revisions, contracts, and amendments.
- Service scheduling and overlap checks.
- External attendance import using ExcelJS.
- Service confirmations and guard evaluations.
- Incidents and complaints Kanban.
- Sales and purchase invoices.
- BullMQ/Redis PDF processing and Local/S3/MinIO storage.
- Arabic RTL and English LTR interface.
- Light, dark, system, and semi-dark sidebar modes.
- Resizable and collapsible sidebar without content overlap.
- Responsive tables and mobile navigation.
- Self-checking Windows installation scripts.

## Still required before production

- Versioned Prisma migration baseline and deployment pipeline.
- Complete accounting journals, credit/debit notes, and reconciliation.
- Payroll engine if internal payroll remains in scope.
- Configurable approval matrices and delegation.
- Customer portal and electronic signatures.
- Email/SMS/WhatsApp delivery.
- ZATCA integration where legally required.
- Malware scanning for uploads.
- Backup, restore, and disaster-recovery automation.
- Full E2E, load, penetration, and accessibility testing.
- Separate English legal PDF templates.

This release is a fixed development distribution, not a certified production release.
