# Security ERP v1.5.1 — Login Error Fix

## Problem

The login page displayed the raw NestJS response `Invalid email or password` in a global Sonner toast. This caused an English message inside the Arabic RTL screen and placed the failure outside the login card.

## Fix

- Login failures now render inside the login card.
- HTTP 401 maps to a generic Arabic/English invalid-credentials message.
- HTTP 429, network failures, and unexpected server failures have separate localized messages.
- Raw API messages are never rendered by the login screen.
- The API returns a stable `AUTH_INVALID_CREDENTIALS` code.
- The error clears when the user edits either credential field.

## Authentication note

The placeholders are examples, not credentials. The default development seed creates `admin@security-erp.local`; its password is defined by the local seed process and should be changed before production.

## Database impact

No Prisma migration is required. Existing users and passwords are unchanged.
