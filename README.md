# Security ERP TypeScript v1.5.0

## شاشة دخول آمنة ومتخصصة في v1.5.0

- إزالة بيانات الدخول التجريبية والقيم المعبأة مسبقًا من الشاشة.
- إزالة سطر التقنيات الداخلية من واجهة المستخدم.
- إضافة تبديل العربية والإنجليزية قبل تسجيل الدخول.
- إضافة «تذكرني» بجلسات Cookies آمنة ومستمرة عند الاختيار فقط.
- إضافة رابط استعادة الوصول بتوجيه أمني لا يكشف وجود الحساب.
- اعتماد تصميم بصري خاص بقطاع الحراسة: مواقع، مركز عمليات، مسارات وعقود.
- استخدام أيقونة درع واحدة للعلامة ودعم كامل للهاتف وRTL/LTR.

## تحسينات الواجهة في v1.2.0

- خط عربي أوضح وأكبر باستخدام خطوط النظام الآمنة دون تضمين ملفات خطوط.
- قائمة جانبية احترافية بأيقونات ملونة وحالة نشطة متدرجة.
- تحريك مساحة العمل تلقائيًا عند تغيير عرض القائمة دون تداخل.
- شريط تنقل سفلي للهاتف وقائمة جانبية منزلقة.
- بطاقات ونماذج وجداول ونوافذ محسنة للشاشات الصغيرة.
- ألوان أكثر حيوية مع تباين أفضل في الوضعين الفاتح والداكن.


نظام إدارة شركات الحراسة والخدمات الأمنية، مبني بالكامل بـ TypeScript دون Laravel أو PHP.

## المعمارية

```text
React 18 + TypeScript + Vite + Tailwind CSS
                       │
                       │ REST / JSON / HttpOnly Cookies
                       ▼
               NestJS + TypeScript
                       │
        PostgreSQL + Prisma + Redis + BullMQ
                       │
          Playwright PDF + Local / MinIO / S3
```

## أهم ما تم تحسينه في v1.2.0

- إصلاح تداخل القائمة الجانبية مع لوحة التحكم عند تغيير عرض القائمة.
- استخدام `margin-inline-start` وCSS logical properties لدعم RTL وLTR بصورة صحيحة.
- إصلاح القائمة الجانبية على الهاتف وسطح المكتب.
- إضافة روابط شركات التوريد والتسويات إلى القائمة.
- تطبيق ترجمة إنجليزية على جميع النصوص الثابتة الحالية، بما في ذلك الصفحات والنوافذ والتنبيهات والرسوم البيانية.
- إعادة تحميل محتوى الصفحات عند تغيير اللغة لضمان تحديث الاتجاه والتواريخ.
- ترجمة الحالات والأدوار والأولويات بدل عرض رموز مثل `IN_REVIEW` و`MEDIUM`.
- تنسيق التواريخ والأرقام بحسب العربية أو الإنجليزية.
- إصلاح الوضع الداكن والرسوم البيانية عند اختيار وضع النظام.
- إصلاح الجداول على الشاشات الصغيرة بإضافة تمرير أفقي.
- إصلاح صفحة شركات التوريد وأخطاء TypeScript المرتبطة بها.
- إصلاح تحميل ExcelJS وMulter.
- إصلاح مقارنات Prisma enums.
- إضافة استجابة صحيحة لمسار `GET /api/v1`.
- تثبيت إصدارات NestJS 10 وRxJS وVite وApexCharts المتوافقة.
- إضافة تثبيت ذاتي الإصلاح لمسح `node_modules` المتعارضة وإعادة بنائها عند الحاجة.
- استخدام PostgreSQL على المنفذ `5433` لتجنب تعارض PostgreSQL المحلي على `5432`.
- منع UTF-8 BOM في ملفات `.env` وJSON التي تنشئها سكربتات Windows.
- إضافة بحث فعلي في الشريط العلوي للتنقل السريع بين وحدات النظام.
- حفظ تغيير اللغة والمظهر السريع في إعدادات المستخدم على الخادم.
- إصلاح القائمة المطوية على الهاتف بحيث تفتح كقائمة كاملة قابلة للاستخدام.
- جعل Light وDark وSemi-Dark Sidebar أوضاعًا مختلفة فعليًا.
- جعل بيانات Seed غير مدمرة؛ لا تعيد ضبط كلمة المرور أو تسلسل أرقام المستندات عند إعادة التثبيت.

## اللغات

واجهة النظام تدعم:

```text
العربية: RTL
English: LTR
```

النصوص والحقول والعناوين والحالات والتنبيهات تتغير مع اللغة. أما أسماء العملاء والحراس والعقود والبيانات التي أدخلها المستخدم فتبقى كما تم إدخالها، لأنها بيانات وليست نصوص واجهة.

قوالب PDF الحالية عربية بالدرجة الأولى وتحتاج إلى قوالب إنجليزية منفصلة إذا كان المطلوب إصدار المستند القانوني باللغتين.

## نموذج العمل

```text
عميل وموقع
→ عرض سعر وإصدارات
→ عقد وملحقات
→ موظفون وحراس داخليون أو خارجيون أو موردون
→ جدولة خدمة للتخطيط
→ استيراد حضور من نظام خارجي
  أو إثبات خدمة معتمد من العميل
→ فاتورة وتحصيل
→ تسوية حارس خارجي أو شركة توريد
→ PDF وتقارير وسجل تدقيق
```

## المتطلبات على Windows 11

- Node.js 20 أو أحدث. تم تصميم السكربتات للعمل أيضًا مع Node.js 24.
- Docker Desktop مع Linux Engine.
- Docker Compose v2.
- VS Code موصى به.
- اتصال بالإنترنت أثناء أول تثبيت لتنزيل حزم npm وصور Docker وChromium.

لا يحتاج المشروع إلى XAMPP أو PHP أو Composer أو Laravel.

## تثبيت نسخة جديدة

فك الملف في مجلد جديد وافتح المجلد الذي يحتوي على `package.json`، ثم:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\CHECK_WINDOWS.ps1
.\INSTALL_WINDOWS.ps1
```

المثبت يقوم بـ:

- إنشاء `.env` دون BOM.
- إنشاء أسرار JWT عشوائية.
- تشغيل PostgreSQL على `5433`.
- تشغيل Redis وMinIO.
- تثبيت npm workspaces بنمط hoisted.
- التحقق من إصدارات NestJS وRxJS وVite.
- تنظيف أي شجرة حزم متعارضة وإعادة تثبيتها تلقائيًا.
- توليد Prisma Client.
- إنشاء مخطط قاعدة البيانات والبيانات التجريبية.
- تنزيل Chromium.
- بناء الواجهة والـ API.

ثم:

```powershell
.\RUN_WINDOWS.ps1
```

## ترقية مشروع موجود دون حذف البيانات

أوقف النسخة القديمة، ثم فك الإصدار الجديد في مجلد جديد. لأن `docker-compose.yml` يستخدم اسم مشروع ثابتًا، يمكن للنسخة الجديدة الاتصال بأحجام PostgreSQL وRedis وMinIO الحالية.

من مجلد النسخة القديمة:

```powershell
docker compose down
```

لا تستخدم `-v` لأن ذلك يحذف البيانات. بعد ذلك افتح مجلد الإصدار الجديد وشغّل:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\CHECK_WINDOWS.ps1
.\INSTALL_WINDOWS.ps1
.\RUN_WINDOWS.ps1
```

ملف Seed في هذا الإصدار لا يعيد ضبط كلمة مرور المستخدم الموجود ولا يعيد عدادات أرقام المستندات إلى البداية.

## الروابط

```text
Web:      http://localhost:5173
API:      http://localhost:3000/api/v1
Health:   http://localhost:3000/api/v1/health
Swagger:  http://localhost:3000/docs
MinIO:    http://localhost:9001
```

الحساب التجريبي:

```text
Email: admin@security-erp.local
Password: password
```

## التحقق

```powershell
.\VERIFY_WINDOWS.ps1
```

أو:

```powershell
npm run validate:static
npm run build
npm test
```

## قاعدة البيانات

عنوان التطوير الافتراضي:

```env
DATABASE_URL=postgresql://security_erp:security_erp_dev@127.0.0.1:5433/security_erp?schema=public
```

لا تستخدم `prisma migrate reset` أو حذف Docker volumes إذا كانت لديك بيانات تريد الاحتفاظ بها.

## ملاحظات الإنتاج

هذه نسخة تطوير تشغيلية وليست اعتمادًا إنتاجيًا نهائيًا. قبل الإنتاج يلزم:

- Prisma migrations إصدارية بدل `db push`.
- نسخ احتياطي واستعادة واختبار كوارث.
- اختبار E2E وأداء وأمن.
- مراجعة الصلاحيات الدقيقة.
- مراجعة قانونية للعقود والفواتير.
- تكامل الفوترة الإلكترونية عند الحاجة.
- معالجة نتائج `npm audit` بعد اختبار الترقيات، دون استخدام `npm audit fix --force` عشوائيًا.

## v1.3.0 — Tooltips, functional actions and printing

This release completes the visible table actions and official-document workflow:

- every button receives a hover/focus tooltip;
- contract, invoice, quotation, client and worker detail actions are functional;
- client and worker edit buttons are functional;
- new contract and invoice buttons open working create forms;
- quotation revision and conversion actions are connected;
- invoices support payment recording;
- official PDF preview, print and download are available for quotations, contracts, amendments, invoices, service confirmations, settlements and payment receipts;
- reports can be printed directly from the browser.

PDF generation requires Redis, the BullMQ processor and Playwright Chromium. Run `INSTALL_WINDOWS.ps1` before the first use.

## v1.4.0 — نظام التصميم الموحّد

يطبّق هذا الإصدار مكونات وألوانًا وسلوكًا موحدًا على جميع الشاشات، بما في ذلك الجداول، حالات الفراغ، التواريخ، رفع الملفات، القوائم المنسدلة، الرسوم البيانية، شارات الحالة، الفوتر، RTL/LTR والتجاوب مع الهاتف. راجع `UNIFIED_DESIGN_SYSTEM_V1.4.0.md` و`SECURITY_ERP_VALIDATION_REPORT_V1.4.0.md` للتفاصيل.

## Supabase and Vercel deployment

Version 1.6.0 includes a Vercel serverless NestJS entry point, Supabase PostgreSQL pooler support, optional Supabase Storage, and cross-origin authentication support. See `SUPABASE_VERCEL_DEPLOYMENT_AR.md` and run `npm run check:supabase-vercel` before deployment.

