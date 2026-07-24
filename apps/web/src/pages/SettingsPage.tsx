import { useMutation } from '@tanstack/react-query';
import { Languages, LayoutPanelLeft, MonitorCog, Moon, Printer, Save, Sun, Type } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { RangeField, SelectField, ToggleSwitch } from '../components/ui/FormControls';
import { PageHeader } from '../components/ui/PageHeader';
import { useUiStore } from '../stores/ui-store';

export function SettingsPage() {
  const ui = useUiStore();

  const changeLocale = (locale: 'ar' | 'en') => {
    ui.setPreference('locale', locale);
    void api.patch('/settings/preferences', { locale }).catch(() => undefined);
  };

  const save = useMutation({
    mutationFn: () => api.patch('/settings/preferences', {
      locale: ui.locale,
      theme: ui.theme,
      sidebarTheme: ui.sidebarTheme,
      sidebarCollapsed: ui.sidebarCollapsed,
      sidebarWidth: ui.sidebarWidth,
      uiScale: ui.uiScale,
      density: ui.density,
      paperSize: ui.paperSize,
      printOrientation: ui.printOrientation,
    }),
    onSuccess: () => toast.success('تم حفظ تفضيلات الواجهة.'),
    onError: () => toast.error('تعذر حفظ التفضيلات.'),
  });

  return (
    <>
      <PageHeader title="إعدادات الواجهة" subtitle="المظهر واللغة والحجم والقائمة والطباعة" action={<button type="button" className="btn-primary" onClick={() => save.mutate()} disabled={save.isPending}><Save size={18} /> حفظ الإعدادات</button>} />

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card">
          <div className="mb-5 flex items-center gap-3"><div className="summary-icon summary-neutral"><MonitorCog size={23} /></div><div><h2 className="card-title">المظهر</h2><p className="text-xs muted">اختر الوضع المناسب للعمل</p></div></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { value: 'light', label: 'فاتح', icon: Sun },
              { value: 'dark', label: 'داكن', icon: Moon },
              { value: 'system', label: 'النظام', icon: MonitorCog },
            ].map((option) => {
              const Icon = option.icon;
              const selected = ui.theme === option.value;
              return (
                <button type="button" key={option.value} className={`rounded-xl border p-4 text-center transition ${selected ? 'border-primary-500 bg-primary-500/10 text-primary-500' : ''}`} style={{ borderColor: selected ? undefined : 'var(--border)' }} onClick={() => ui.setPreference('theme', option.value as typeof ui.theme)}>
                  <Icon className="mx-auto mb-2" size={24} /><div className="font-extrabold">{option.label}</div>
                </button>
              );
            })}
          </div>
          <div className="mt-6">
            <SelectField label="لون القائمة الجانبية" value={ui.sidebarTheme} onChange={(value) => ui.setPreference('sidebarTheme', value as typeof ui.sidebarTheme)}>
              <option value="light">فاتحة</option>
              <option value="dark">داكنة</option>
              <option value="semi-dark">داكنة جزئيًا</option>
            </SelectField>
          </div>
        </section>

        <section className="card">
          <div className="mb-5 flex items-center gap-3"><div className="summary-icon summary-info"><Languages size={23} /></div><div><h2 className="card-title">اللغة والاتجاه</h2><p className="text-xs muted">يتغير اتجاه النظام والتواريخ والأرقام تلقائيًا</p></div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" className={`rounded-xl border p-4 ${ui.locale === 'ar' ? 'border-primary-500 bg-primary-500/10 text-primary-500' : ''}`} style={{ borderColor: ui.locale === 'ar' ? undefined : 'var(--border)' }} onClick={() => changeLocale('ar')}>العربية — RTL</button>
            <button type="button" className={`rounded-xl border p-4 ${ui.locale === 'en' ? 'border-primary-500 bg-primary-500/10 text-primary-500' : ''}`} style={{ borderColor: ui.locale === 'en' ? undefined : 'var(--border)' }} onClick={() => changeLocale('en')}>English — LTR</button>
          </div>
        </section>

        <section className="card">
          <div className="mb-5 flex items-center gap-3"><div className="summary-icon summary-positive"><Type size={23} /></div><div><h2 className="card-title">حجم الواجهة والخط</h2><p className="text-xs muted">تكبر الخطوط والأيقونات والبطاقات والمسافات معًا</p></div></div>
          <RangeField
            label="نسبة التكبير"
            value={ui.uiScale}
            onChange={(value) => ui.setPreference('uiScale', value)}
            min={0.95}
            max={1.3}
            step={0.05}
            minLabel="95%"
            maxLabel="130%"
            valueLabel={`${Math.round(ui.uiScale * 100)}%`}
          />
        </section>

        <section className="card">
          <div className="mb-5 flex items-center gap-3"><div className="summary-icon summary-warning"><LayoutPanelLeft size={23} /></div><div><h2 className="card-title">القائمة الجانبية</h2><p className="text-xs muted">يتحرك المحتوى تلقائيًا مع تغيير العرض</p></div></div>
          <ToggleSwitch label="طي القائمة إلى أيقونات" description="يوفر مساحة أكبر للوحة التحكم على الشاشات الصغيرة." checked={ui.sidebarCollapsed} onChange={(checked) => ui.setPreference('sidebarCollapsed', checked)} />
          <div className="mt-5">
            <RangeField
              label="عرض القائمة"
              value={ui.sidebarWidth}
              onChange={(value) => ui.setPreference('sidebarWidth', value)}
              min={240}
              max={380}
              step={10}
              minLabel="240px"
              maxLabel="380px"
              valueLabel={`${ui.sidebarWidth}px`}
              disabled={ui.sidebarCollapsed}
            />
          </div>
          <div className="mt-5">
            <SelectField label="كثافة العرض" value={ui.density} onChange={(value) => ui.setPreference('density', value as typeof ui.density)}>
              <option value="comfortable">مريحة</option>
              <option value="compact">مضغوطة</option>
            </SelectField>
          </div>
        </section>

        <section className="card xl:col-span-2">
          <div className="mb-5 flex items-center gap-3"><div className="summary-icon summary-danger"><Printer size={23} /></div><div><h2 className="card-title">إعدادات المستندات والطباعة</h2><p className="text-xs muted">تُستخدم في الطباعة وقوالب PDF الرسمية</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="حجم الورق" value={ui.paperSize} onChange={(value) => ui.setPreference('paperSize', value as typeof ui.paperSize)}><option value="A4">A4</option><option value="Letter">Letter</option></SelectField>
            <SelectField label="الاتجاه" value={ui.printOrientation} onChange={(value) => ui.setPreference('printOrientation', value as typeof ui.printOrientation)}><option value="portrait">عمودي</option><option value="landscape">أفقي</option></SelectField>
          </div>
        </section>
      </div>
    </>
  );
}
