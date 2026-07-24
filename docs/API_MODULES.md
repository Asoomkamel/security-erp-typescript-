# API Modules

Base URL: `/api/v1`

| Module | Main endpoints |
|---|---|
| Auth | `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me` |
| Health | `/health` |
| Dashboard | `/dashboard/summary` |
| Branches | `/branches` |
| Users | `/users` |
| Clients | `/clients` |
| Sites | `/sites`, `/clients/:clientId/sites` |
| Workers | `/workers` |
| Providers | `/providers` |
| Quotations | `/quotations`, revisions, status, conversion |
| Contracts | `/contracts`, status |
| Amendments | `/amendments`, status |
| Schedules | `/schedules`, status |
| Attendance imports | `/attendance-imports`, approve |
| Service confirmations | `/service-confirmations`, status |
| Evaluations | `/evaluations` |
| Incidents | `/incidents`, status/timeline |
| Settlements | `/settlements`, status |
| Invoices | `/invoices`, status, payment, create from confirmation |
| Documents | `/documents/pdf`, `/documents/:id`, `/documents/:id/file` |
| Settings | `/settings/preferences` |
| Audit | `/audit` |

Swagger provides the exact DTOs, examples and enum values at `http://localhost:3000/docs`.
