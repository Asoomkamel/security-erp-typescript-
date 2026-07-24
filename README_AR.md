# إصلاح تسجيل الدخول v1.5.1

يمنع هذا التحديث عرض رسالة NestJS الإنجليزية الخام داخل الواجهة العربية.

التغييرات:
- عرض خطأ تسجيل الدخول داخل بطاقة الدخول بدل Toast أعلى الشاشة.
- ترجمة أخطاء 401 و429 وتعطل الشبكة والأخطاء العامة.
- عدم عرض `error.response.data.message` للمستخدم.
- استخدام رمز API ثابت `AUTH_INVALID_CREDENTIALS`.
- مسح رسالة الخطأ عند تعديل البريد أو كلمة المرور.

التطبيق:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
& ".\APPLY_V1.5.1_LOGIN_ERROR_FIX.ps1" -ProjectRoot "C:\Users\MSI\Desktop\projects\security-erp-typescript"
```

لا توجد تغييرات على Prisma أو قاعدة البيانات.
