# Security ERP v1.6.0 — Supabase/Vercel Validation

## Implemented

- Prisma runtime connection through `DATABASE_URL`.
- Prisma schema connection through `DIRECT_URL`.
- Supabase PostgreSQL connection-pooler examples.
- Cached NestJS serverless bootstrap for Vercel.
- Separate Vercel configuration for the API and Vite web application.
- Configurable secure and cross-origin cookies.
- CSRF token transport that works when the frontend and API use different hosts.
- Supabase Storage adapter using the server-side service-role key.
- Automatic BullMQ disablement on Vercel with synchronous document fallback.
- Liveness and database health endpoints.
- Secure PowerShell database preparation script.
- Arabic deployment guide and environment templates.

## Static validation results

- 163 TypeScript/TSX files parsed successfully.
- 15 JSON files parsed without BOM.
- Relative imports resolved.
- 735 Arabic translation keys are unique.
- 910 Arabic UI literals have English coverage.
- Login, action, design-system, and Supabase/Vercel validators passed.
- Vercel configuration JSON files parsed successfully.
- No `.env`, database password, JWT secret, or Supabase service-role value is included.

## Not executed in the packaging environment

The packaging environment has no Supabase credentials, no Vercel account, and no npm dependency mirror for a complete install. Therefore the following must be executed on the target machine/account:

```text
npm install
npm run build
npm run db:generate
npm run db:push
Vercel API deployment
Vercel Web deployment
Supabase Storage upload/download test
```

PDF rendering still depends on an available Chromium executable. Database, authentication, CRUD, and Supabase Storage adaptation do not depend on Chromium.
