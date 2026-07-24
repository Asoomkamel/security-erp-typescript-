# Security ERP v1.3.1 Translation Build Fix

Fixed four duplicate keys in `apps/web/src/i18n/legacy-translations.ts`:

- معاينة PDF
- عقد جديد
- تنزيل
- فتح

The first definition is retained and later duplicates are removed.
A new `npm run check:translations` command prevents duplicate translation keys from entering future builds.

No database schema, environment, Docker volume, or stored data is changed.
