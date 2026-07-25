# Changelog

## 1.6.0 — Supabase + Vercel deployment

- Added separate Prisma `DATABASE_URL` and `DIRECT_URL` support for Supabase pooling.
- Added a cached NestJS serverless handler for Vercel.
- Added Vercel configurations for the API and Vite frontend.
- Added Supabase Storage support for persistent generated documents.
- Disabled BullMQ workers automatically on Vercel and added inline document processing.
- Added cross-origin CSRF token transport and configurable secure cookie settings.
- Added Supabase preparation scripts, environment examples, health diagnostics, and Arabic deployment documentation.

## 1.5.1 — Localized Login Failure Handling

- Replaced the global English authentication toast with an inline bilingual error inside the login card.
- Mapped 401, 429, network, and unexpected failures to safe localized messages.
- Prevented raw NestJS/API error text from being shown to end users.
- Added a stable `AUTH_INVALID_CREDENTIALS` API error code.
- Clears the form-level authentication error as the user edits credentials.
- Kept the language switch label tied to the destination language.

## 1.5.0 — Secure Login Experience

- Removed visible and prefilled demo credentials.
- Removed internal technology-stack labels from the login screen.
- Added bilingual RTL/LTR language switching before authentication.
- Added secure remember-me cookie behaviour and refresh-session restoration.
- Added a safe password-recovery guidance dialog.
- Added a single brand mark and a guard-operations network visual.
- Added responsive desktop, tablet and mobile login layouts.
- Corrected the inherited unclosed CSS block from v1.4.2.
- Added `npm run check:login`.

## 1.4.2 — Action Reliability and Printing

- Restored table action buttons across contracts, quotations, invoices, clients, workers, and service confirmations.
- Added reusable action buttons with local loading state and accessible tooltips.
- Removed tooltip DOM mutation behaviour that could interfere with translated action labels.
- Added reliable preview, download, and print feedback.
- Added direct PDF rendering fallback when the BullMQ queue is unavailable or delayed.
- Added browser-popup-safe print handling and preview fallback.
- Added action wiring validation to the web build.
- Fixed dashboard chart alignment for Arabic and English.

# Changelog

## 1.4.0 — Unified Design System

- Applied one semantic design system across all administration screens.
- Added reusable DataTable, EmptyState, SummaryCard, localized date/file/select, chart-state and footer components.
- Unified positive, follow-up, danger and neutral colors across KPI cards, status badges, scheduling and charts.
- Replaced all page tables with a paginated zebra-striped table component.
- Added consistent low-data and empty states without full-screen blank containers.
- Replaced native page date/file controls and standardized every page dropdown.
- Added service-confirmation, evaluation, attendance, user, worker and schedule summaries.
- Added a schedule legend and clearer zero/partial chart explanations.
- Added a global footer through AdminLayout.
- Improved WCAG-oriented secondary-text contrast in light and dark modes.
- Expanded complete Arabic-to-English UI coverage and kept RTL/LTR behavior responsive.

## 1.1.0

- Rebuilt the fixed distribution from a clean source tree.
- Fixed responsive sidebar positioning and dashboard overlap in RTL/LTR.
- Added complete interface translation coverage for the existing React screens.
- Added locale-aware status, role, priority, date, time, number, and CSV labels.
- Fixed server-preference hydration so language changes are not reverted on the settings page.
- Fixed system dark-mode chart rendering.
- Added responsive table overflow and improved dark-mode tokens.
- Added missing supplier and settlement navigation entries.
- Added `GET /api/v1` service information.
- Fixed Multer typings, ExcelJS buffer typing, Prisma enum comparisons, provider form typing, and incident priority typing.
- Pinned a compatible NestJS 10 / RxJS / Vite / ApexCharts dependency set.
- Added dependency-tree verification and self-healing Windows installation.
- Moved Docker PostgreSQL host port to 5433.
- Prevented BOM corruption in generated environment files.
- Added static source validation.
- Added functional module search in the top navigation.
- Made quick language and theme changes persist to the user preference API.
- Fixed collapsed-sidebar behavior on mobile by expanding labels in the mobile drawer.
- Gave Light, Dark, and Semi-Dark sidebar modes distinct visuals.
- Added complete labels for all Prisma statuses and document types.
- Prevented the demo seed from resetting passwords, roles, or numbering sequences on later installations.
- Expanded static validation to check translation coverage, routes, RTL layout rules, JSON BOM, and relative imports.

## 1.0.0

- Initial TypeScript monorepo baseline.
## 1.2.0 - Responsive Professional UI

- Rebuilt the sidebar typography and navigation hierarchy for clearer Arabic text.
- Added vivid semantic color accents and gradient active navigation states.
- Prevented sidebar resizing from overlapping the dashboard by using logical content margins.
- Added a mobile bottom navigation bar and responsive sidebar drawer.
- Improved mobile cards, forms, tables, modals, buttons, and safe-area spacing.
- Increased the default interface scale and restricted excessively small text settings.
- Improved dark-mode contrast, shadows, borders, inputs, and table readability.
- Added stronger typography using Windows/system font fallbacks without bundling font files.


## 1.3.0 — Functional actions, global tooltips and official printing

- Added a consistent hover/focus tooltip to every button and button-style action.
- Replaced placeholder contract and invoice buttons with working create flows.
- Added detail modals for contracts, invoices, quotations, clients and workers.
- Added working edit flows for clients and workers.
- Added quotation revision and quotation-to-contract actions.
- Added invoice payment recording.
- Added official PDF preview, direct print and download actions for:
  - quotations
  - contracts
  - contract amendments
  - sales invoices
  - purchase invoices
  - service confirmations
  - settlements
  - payment receipts
- Added browser printing for reports.
- Added Payment/Receipt PDF rendering to the NestJS document service.
- Connected dashboard navigation buttons and the notifications action.
- Added print-friendly CSS and improved action accessibility.
