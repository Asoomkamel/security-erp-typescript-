# Security Notes

- Access and refresh JWTs are HttpOnly cookies.
- Refresh tokens are stored only as Argon2 hashes and rotate after use.
- State-changing cookie-authenticated requests require a CSRF token.
- API input is whitelisted by NestJS ValidationPipe.
- Role guards restrict mutation endpoints.
- Branch checks are performed in domain services.
- Audit logging redacts password/token/secret fields.
- Storage keys are normalized and checked against path traversal.

Before production, add rate limiting, centralized secret management, upload malware scanning, security headers tuned for the deployed frontend, automated dependency audits, E2E authorization tests and a formal incident-response process.

Report vulnerabilities privately to the system owner. Do not include credentials or personal data in a public report.
