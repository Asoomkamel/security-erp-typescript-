# Production Checklist

1. Replace all demonstration passwords and credentials.
2. Use managed PostgreSQL/Redis or hardened private services.
3. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, HTTPS and trusted proxy settings.
4. Restrict `WEB_ORIGIN` to the real frontend origins.
5. Store secrets in a secret manager, not committed `.env` files.
6. Generate and commit versioned Prisma migrations; deploy with `prisma migrate deploy`.
7. Configure S3/MinIO encryption, bucket policy, retention and backups.
8. Run Playwright workers separately from the public API for scale and isolation.
9. Add antivirus scanning and MIME verification to uploads.
10. Configure structured logs, monitoring, alerting and queue dashboards.
11. Test database restore, Redis recovery and document-storage recovery.
12. Review RBAC and branch isolation with real roles and negative tests.
13. Add full E2E tests for quotation-to-contract-to-invoice-to-payment.
14. Conduct penetration testing and dependency audit.
15. Obtain accounting, tax and legal approval for document templates and workflows.
