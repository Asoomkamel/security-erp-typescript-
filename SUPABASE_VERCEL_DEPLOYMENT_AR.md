# نشر نظام درع الأمن على Supabase وVercel

الإصدار: **1.6.0**

هذه النسخة تفصل بين مشروع واجهة React ومشروع NestJS API على Vercel، وتستخدم Supabase PostgreSQL عبر Prisma.

## ما تغير في النظام

- إضافة `DIRECT_URL` إلى Prisma لتفريق اتصال التشغيل عن اتصال إدارة المخطط.
- دعم Supabase Transaction Pooler على المنفذ `6543` للتشغيل Serverless.
- دعم Direct/Session connection على المنفذ `5432` لأوامر `db:push` وعمليات المخطط.
- إضافة NestJS Serverless handler داخل `apps/api/api/index.ts`.
- منع تشغيل BullMQ تلقائيًا على Vercel؛ يتم توليد المستند داخل الطلب عندما تكون الطوابير معطلة.
- دعم Supabase Storage كمخزن دائم بدل نظام الملفات المحلي المؤقت في Vercel.
- دعم CSRF عبر النطاقات المنفصلة؛ ترجع API الرمز إلى الواجهة دون كشف JWT.
- إضافة إعدادات Cookies مناسبة عند فصل نطاق الواجهة عن نطاق API.
- إضافة فحص حياة لا يتصل بقاعدة البيانات: `/api/v1/health/live`.
- إضافة فحص قاعدة البيانات: `/api/v1/health`.

## 1. تجهيز Supabase

من نافذة **Connect** في Supabase انسخ:

1. Transaction Pooler لاستخدامه في `DATABASE_URL`.
2. Direct connection أو Session Pooler لاستخدامه في `DIRECT_URL`.

الصيغة المعتادة:

```env
DATABASE_URL="postgresql://postgres.PROJECT_REF:ENCODED_PASSWORD@POOLER_HOST:6543/postgres?pgbouncer=true&connection_limit=1&pool_timeout=20&sslmode=require"
DIRECT_URL="postgresql://postgres.PROJECT_REF:ENCODED_PASSWORD@POOLER_HOST:5432/postgres?sslmode=require"
```

قد يستخدم الاتصال المباشر مضيفًا بالشكل التالي واسم مستخدم `postgres`:

```env
DIRECT_URL="postgresql://postgres:ENCODED_PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres?sslmode=require"
```

انسخ القيم حرفيًا من Supabase لأن المضيف والمنطقة يختلفان حسب المشروع.

### تطبيق الجداول

من Windows PowerShell:

```powershell
Set-Location "C:\Users\MSI\Desktop\projects\security-erp-typescript"
Set-ExecutionPolicy -Scope Process Bypass

.\PREPARE_SUPABASE_DATABASE.ps1 `
  -ProjectRoot "C:\Users\MSI\Desktop\projects\security-erp-typescript" `
  -ProjectRef "YOUR_PROJECT_REF" `
  -PoolerHost "YOUR_POOLER_HOST" `
  -Seed
```

لا تستخدم `-Seed` على قاعدة تحتوي بيانات إنتاج إلا بعد مراجعة سكربت Seed.

## 2. إعداد Supabase Storage

أنشئ Bucket خاصًا باسم:

```text
security-erp-documents
```

يمكن تشغيل الملف التالي في Supabase SQL Editor:

```text
apps/api/prisma/supabase/001_storage_setup.sql
```

ضع `SUPABASE_SERVICE_ROLE_KEY` في مشروع API فقط. لا تضعه في واجهة React، ولا تبدأ اسمه بـ `VITE_`.

## 3. إنشاء مشروع API في Vercel

أنشئ مشروعًا من مستودع GitHub نفسه، ثم اضبط:

```text
Root Directory: apps/api
```

سيستخدم Vercel الملف:

```text
apps/api/vercel.json
```

أضف متغيرات البيئة التالية إلى Production وPreview حسب الحاجة:

```env
NODE_ENV=production
DATABASE_URL=...
DIRECT_URL=...
JWT_ACCESS_SECRET=قيمة عشوائية طويلة لا تقل عن 32 حرفًا
JWT_REFRESH_SECRET=قيمة عشوائية مختلفة لا تقل عن 32 حرفًا
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL_DAYS=7
WEB_ORIGIN=https://YOUR-WEB-PROJECT.vercel.app
COOKIE_SECURE=true
COOKIE_SAME_SITE=none
QUEUE_ENABLED=false
STORAGE_DRIVER=supabase
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_STORAGE_BUCKET=security-erp-documents
ENABLE_SWAGGER=false
```

يمكن إنشاء الأسرار في PowerShell:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

بعد النشر اختبر:

```text
https://YOUR-API-PROJECT.vercel.app/api/v1/health/live
https://YOUR-API-PROJECT.vercel.app/api/v1/health
```

الأول يؤكد أن دالة Vercel تعمل، والثاني يؤكد اتصال Supabase PostgreSQL.

## 4. إنشاء مشروع الواجهة في Vercel

أنشئ مشروعًا ثانيًا من المستودع نفسه، واترك Root Directory على جذر المستودع.

سيستخدم Vercel ملف `vercel.json` الموجود في الجذر ويبني:

```text
apps/web/dist
```

أضف:

```env
VITE_API_URL=https://YOUR-API-PROJECT.vercel.app/api/v1
```

بعد معرفة رابط الواجهة النهائي، ارجع إلى مشروع API وحدّث:

```env
WEB_ORIGIN=https://YOUR-WEB-PROJECT.vercel.app
```

ثم أعد نشر API.

## 5. النطاقات والكوكيز

عند فصل الواجهة وAPI على نطاقين:

```env
COOKIE_SECURE=true
COOKIE_SAME_SITE=none
```

يجب أن يحتوي `WEB_ORIGIN` على رابط الواجهة كاملًا دون `/` في النهاية. يمكن إضافة أكثر من رابط مفصول بفاصلة:

```env
WEB_ORIGIN=https://app.example.com,https://security-erp-web.vercel.app
```

## 6. Redis وBullMQ

Vercel لا يشغّل Worker دائمًا. لذلك الإعداد الافتراضي هو:

```env
QUEUE_ENABLED=false
```

عند الحاجة إلى طوابير PDF حقيقية، شغّل Worker على خدمة Node مستمرة وأضف Redis مُدارًا، ثم استخدم `QUEUE_ENABLED=true` في تلك الخدمة فقط.

## 7. ملفات PDF

قاعدة البيانات والتخزين أصبحا متوافقين مع Vercel، لكن تشغيل Chromium داخل Serverless يعتمد على توفر متصفح متوافق وحجم الدالة والمهلة. عند ظهور خطأ `Executable doesn't exist` استخدم Worker منفصلًا لتوليد PDF أو عيّن:

```env
PDF_BROWSER_EXECUTABLE_PATH=/path/to/chromium
```

هذا القيد لا يمنع تشغيل بقية وحدات النظام أو قاعدة البيانات.

## 8. متغيرات لا يجب رفعها إلى GitHub

لا ترفع:

```text
DATABASE_URL
DIRECT_URL
SUPABASE_SERVICE_ROLE_KEY
JWT_ACCESS_SECRET
JWT_REFRESH_SECRET
```

ملفات `.env` محمية في `.gitignore`، بينما `.env.example` آمن لأنه لا يحتوي قيمًا حقيقية.

## 9. اختبار نهائي

1. `/api/v1/health/live` يرجع `status: ok`.
2. `/api/v1/health` يرجع `database: connected`.
3. تسجيل الدخول يعمل من نطاق الواجهة.
4. إنشاء عميل أو عقد لا يعرض خطأ CSRF.
5. إعادة تحميل الصفحة تستعيد الجلسة.
6. ملف جديد يظهر في Supabase Storage عند نجاح توليد المستند.
