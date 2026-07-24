# Security ERP Action Validation — v1.4.2

## Corrected workflows

- View contract, quotation, invoice, client, and worker details.
- Edit client and worker records.
- Approve service confirmations and create invoices.
- Create quotation revisions and convert quotations to contracts.
- Preview, print, and download quotations, contracts, invoices, amendments, service confirmations, settlements, and payment receipts.

## Reliability changes

1. Shared `ActionButton` handles click isolation, loading, disabled state, keyboard access, errors, and tooltips.
2. Action table cells explicitly accept pointer events and stay above zebra-row styling.
3. Tooltip rendering no longer changes DOM attributes or installs a mutation observer.
4. PDF requests use BullMQ first and a direct NestJS rendering endpoint as a fallback.
5. Print windows are opened synchronously to avoid browser popup blocking.
6. Every PDF action displays loading, success, or failure feedback.

## Data impact

No Prisma schema changes and no database reset are required.
