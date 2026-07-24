# Business Workflows

## 1. Sales cycle

```text
Client
→ Site
→ Quotation Draft
→ Internal Review
→ Sent / Client Review
→ Accepted
→ Convert to Contract
→ Contract Sites and Service Terms
→ Active Contract
```

Quotation revisions preserve the original number and increase `revision`.

## 2. Contract changes

```text
Active Contract
→ Contract Amendment
→ Pending Approval
→ Approved
→ Effective Date and Financial Impact
→ PDF copy
```

The original contract remains unchanged for auditability.

## 3. Resource model

Workers are classified as:

- Employee.
- Internal guard.
- External guard.
- Supplier guard.

Payment frequencies:

- Hourly.
- Per shift.
- Daily.
- Weekly.
- Biweekly.
- Monthly.
- Per task.
- Fixed contract.

## 4. Service planning

Schedules are planning assignments only. They do not represent attendance.

```text
Contract + Site + Worker + Time Range
→ overlap validation
→ planned / confirmed / completed / cancelled
```

## 5. Attendance from an external system

```text
CSV/XLSX upload
→ header mapping
→ employee number matching
→ row validation
→ HAS_ERRORS or READY
→ approval
```

No GPS, geofencing or direct guard check-in is included.

## 6. Client service confirmation

```text
Client/service period
→ scheduled vs actual guards and shifts
→ overtime and deductions
→ client feedback
→ review
→ approval
→ sales invoice
```

## 7. Guard evaluation

Evaluation dimensions:

- Punctuality.
- Appearance.
- Conduct.
- Instruction compliance.
- Responsiveness.
- Replacement request.

## 8. External guard/provider settlement

```text
Approved service records
→ settlement lines
→ deductions
→ review and approval
→ partial/full payment
→ settlement PDF
```

## 9. Incidents and complaints

```text
NEW → IN_REVIEW → RESOLVED → CLOSED
```

Each transition creates a timeline entry.

## 10. Documents

Official PDFs are generated server-side and stored as immutable versions. The browser preview is not the source document.
