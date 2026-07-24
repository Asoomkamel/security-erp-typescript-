# Security ERP v1.5.0 — Secure Login Experience

## Scope

This release redesigns the Security Shield login experience without changing the
database schema or deleting any existing data.

## Security and privacy

- Removed all prefilled demo credentials from the form.
- Removed the visible demo account and plain-text password.
- Removed the internal TypeScript / React / NestJS / PostgreSQL technology line.
- The password remains masked by default and may be revealed only by the user.
- Added a neutral account-recovery dialog that does not expose whether an email exists.
- Added session-only cookies by default.
- “Remember me” persists the refresh and CSRF cookies only when explicitly selected.
- Refresh-token rotation continues to be used.

## Branding and design

- Preserves the purple brand identity and the existing Arabic font stack.
- Uses a single shield brand mark.
- Replaces the generic glow with an abstract guard-operations network.
- Uses guard sites, operations, routes and contract-document concepts.
- Preserves the marketing message:
  “إدارة العقود والخدمات الأمنية في منصة واحدة.”
- Preserves the supporting services description.

## UX

- Arabic and English may be switched before signing in.
- Full RTL and LTR support.
- Responsive desktop, tablet and mobile layout.
- Added “Remember me”.
- Added “Forgot password?” with secure administrator-reset guidance.
- Added show/hide password.
- Added autocomplete and accessible labels.
- The form is vertically balanced and avoids the previous unused upper space.

## Authentication behaviour

When “Remember me” is not selected, refresh and CSRF cookies are browser-session
cookies. When selected, they persist for `JWT_REFRESH_TTL_DAYS`.

The application bootstrap now attempts `/auth/refresh` when `/auth/me` fails, so
a remembered session can be restored after the access token expires.

## Database impact

No Prisma migration is required.
