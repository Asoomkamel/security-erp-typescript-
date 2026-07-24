# تحديث إجراءات Security ERP v1.4.2

يعالج توقف أزرار العرض والتعديل والمعاينة والطباعة والتنزيل.

## التطبيق

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\APPLY_V1.4.2_ACTION_FIX.ps1 -ProjectRoot "C:\Users\MSI\Desktop\projects\security-erp-typescript"
```

لا يغير ملف `.env` أو قاعدة PostgreSQL أو Docker volumes، ولا يحتاج إلى `db:push` أو `db:seed`.
