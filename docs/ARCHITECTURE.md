# Architecture

## Monorepo

```text
security-erp-typescript/
├── apps/
│   ├── api/       NestJS, Prisma, BullMQ, Swagger, Jest
│   └── web/       React 18, Vite, Tailwind
├── packages/
│   └── shared/    Zod schemas and shared TypeScript types
├── docker-compose.yml
└── *.ps1          Windows setup and run scripts
```

## API layering

```text
Controller
→ DTO validation / authentication / role guard
→ Domain service
→ Prisma transaction
→ PostgreSQL
```

Cross-cutting services:

- `AuditInterceptor`: يسجل عمليات POST/PUT/PATCH/DELETE بعد نجاحها.
- `SequencesService`: يولد أرقامًا ذرية للمستندات داخل كل فرع وسنة.
- `StorageService`: Local أو S3-compatible.
- `DocumentsService`: ينشئ سجل المستند ويرسله إلى Queue.
- `PdfProcessor`: BullMQ worker لتوليد PDF.

## Authentication

- Login باستخدام Passport Local.
- Access JWT قصير العمر داخل HttpOnly cookie.
- Refresh JWT داخل HttpOnly cookie بمسار محدود.
- يتم تخزين Hash للـ refresh token في PostgreSQL.
- عند refresh يتم إبطال الرمز السابق وإصدار جلسة جديدة.
- Mutations تتطلب CSRF cookie + `X-CSRF-Token` header.
- Axios يضيف CSRF header تلقائيًا.

## Authorization

- RBAC بواسطة `@Roles(...)` و`RolesGuard`.
- جميع سجلات الأعمال تحمل `branchId` مباشرة أو تُربط بعقد/عميل تابع للفرع.
- الخدمات تتحقق من أن المراجع مثل العميل والعامل والمورد والموقع تنتمي إلى الفرع نفسه.

## Data boundaries

- `Branch` هو حدود العزل الأساسية.
- `NumberSequence` يمنع تكرار الأرقام بسبب الاعتماد على count.
- المستندات المالية لا تُحذف في التصميم المقترح؛ يتم تغيير الحالة أو إصدار مستند عكسي.
- Prisma Decimal يستخدم للقيم المالية.

## Queue and PDF

```text
POST /documents/pdf
→ Document(QUEUED)
→ Redis/BullMQ
→ PdfProcessor(PROCESSING)
→ Playwright Chromium
→ Storage
→ Document(READY)
```

## Frontend state

- TanStack Query: server state, caching, invalidation.
- Zustand: authentication snapshot and UI preferences.
- React Hook Form/Zod are available for typed form expansion.
- Axios: credentials, CSRF, refresh retry.
- i18next: Arabic/English and RTL/LTR.

## Design system

Vuexy-inspired but implemented as custom Tailwind components:

- Primary `#7367F0`.
- Success `#28C76F`.
- Warning `#FF9F43`.
- Danger `#EA5455`.
- Info `#00CFE8`.
- Light, Dark, System and Semi-dark sidebar.
- Resizable/collapsible RTL-aware sidebar.
- KPI cards, clean tables, modals, Kanban, charts and responsive layouts.
