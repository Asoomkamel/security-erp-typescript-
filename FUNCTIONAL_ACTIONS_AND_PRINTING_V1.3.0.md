# Security ERP v1.3.0 — Functional actions and printing

## Action audit

The visible action buttons were reviewed across the React application. Placeholder buttons on the main business pages were connected to actual API calls, detail modals, editing flows, navigation or user feedback.

## Global tooltips

Every `button`, primary/secondary action link and element with `role="button"` receives a tooltip. The tooltip:

- uses `aria-label`, title, visible text or the Lucide icon as its label source;
- appears on mouse hover and keyboard focus;
- is rendered as a fixed overlay so table overflow does not clip it;
- follows Arabic and English labels through the translation bridge.

## Official documents

PDF jobs continue to run through NestJS, BullMQ, Redis, Playwright and the configured storage driver. The UI can now preview, print and download each supported document.

Supported document types:

- quotation;
- client security-services contract;
- contract amendment;
- sales invoice;
- purchase invoice;
- service confirmation;
- external guard or supplier settlement;
- payment receipt.

## Important runtime requirements

- Redis must be running so BullMQ can process PDF jobs.
- Playwright Chromium must be installed by `INSTALL_WINDOWS.ps1`.
- Local, MinIO or S3 storage must be reachable according to `apps/api/.env`.
