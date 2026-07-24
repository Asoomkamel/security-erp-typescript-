# Action Reliability v1.4.2

This release repairs action buttons across tables and document workflows.

- Replaced fragile DOM-mutating tooltips with read-only event delegation.
- Added a reusable ActionButton with local loading state and error handling.
- Added action-cell pointer and stacking safeguards.
- Added visible progress notifications for preview, print and download.
- Added a synchronous PDF fallback endpoint when Redis/BullMQ processing is unavailable.
- Opens the print window synchronously to avoid browser popup blocking.
- Preserves queue-based PDF generation as the primary path.

No Prisma schema change is required.
