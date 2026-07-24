import { useQuery } from '@tanstack/react-query';
import ReactApexChart from 'react-apexcharts';
import { Banknote, BriefcaseBusiness, Download, FileBarChart2, Printer, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ApexOptions } from 'apexcharts';
import { api } from '../api/client';
import { ChartState } from '../components/ui/ChartState';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { useResolvedTheme } from '../hooks/useResolvedTheme';
import { translateArabicText } from '../i18n/legacy-translations';
import { useUiStore } from '../stores/ui-store';
import { formatLocalizedDate, getCurrentIntlLocale } from '../utils/locale';

export function ReportsPage() {
  const resolvedTheme = useResolvedTheme();
  const locale = useUiStore((state) => state.locale);
  const [from, setFrom] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const { data, refetch, isFetching } = useQuery({
    queryKey: ['reports-summary', from, to],
    queryFn: () => api.get('/dashboard/summary', { params: { from, to } }).then((response) => response.data),
  });

  const coverage = data?.coverage ?? [];
  const hasCoverage = coverage.some((item: any) => Number(item.planned) > 0 || Number(item.completed) > 0);
  const revenue = Number(data?.kpis.monthlyRevenue ?? 0);
  const donutSeries = [data?.kpis.activeGuards ?? 0, data?.kpis.guardsOnLeave ?? 0, data?.kpis.openIncidents ?? 0, data?.kpis.activeContracts ?? 0];
  const hasDistribution = donutSeries.some((value) => Number(value) > 0);

  const areaOptions: ApexOptions = useMemo(() => ({
    chart: { toolbar: { show: false }, background: 'transparent', fontFamily: 'inherit' },
    theme: { mode: resolvedTheme === 'dark' ? 'dark' : 'light' },
    colors: ['#7367F0'],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 3 },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.04, stops: [0, 90, 100] } },
    grid: { borderColor: resolvedTheme === 'dark' ? '#465268' : '#ddd9e8', strokeDashArray: 4 },
    xaxis: { categories: coverage.map((item: any) => formatLocalizedDate(item.date, { month: '2-digit', day: '2-digit' })) },
    yaxis: { min: 0, forceNiceScale: true },
    tooltip: { shared: true, intersect: false },
  }), [coverage, resolvedTheme]);

  const exportCsv = () => {
    const label = (value: string) => locale === 'en' ? translateArabicText(value) : value;
    const rows = [
      [label('المؤشر'), label('القيمة')],
      [label('الحراس النشطون'), data?.kpis.activeGuards ?? 0],
      [label('الحراس في إجازة'), data?.kpis.guardsOnLeave ?? 0],
      [label('البلاغات المفتوحة'), data?.kpis.openIncidents ?? 0],
      [label('إيرادات الشهر'), data?.kpis.monthlyRevenue ?? 0],
      [label('العقود النشطة'), data?.kpis.activeContracts ?? 0],
    ];
    const csv = '\ufeff' + rows.map((row) => row.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `security-erp-report-${from}-${to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader title="التقارير" subtitle="مؤشرات قابلة للتصفية والتصدير" action={<div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary" onClick={() => window.print()}><Printer size={18} /> طباعة التقرير</button><button type="button" className="btn-primary" onClick={exportCsv}><Download size={18} /> تصدير CSV</button></div>} />

      <section className="card mb-6">
        <div className="grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
          <LocalizedDateField label="من" value={from} onChange={setFrom} required />
          <LocalizedDateField label="إلى" value={to} onChange={setTo} required />
          <button className="btn-secondary" onClick={() => void refetch()} disabled={isFetching}><RefreshCw size={17} className={isFetching ? 'animate-spin' : ''} /> تحديث</button>
        </div>
      </section>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="الحراس النشطون" value={data?.kpis.activeGuards ?? 0} description="المتاحون للتوزيع التشغيلي" icon={ShieldCheck} tone="success" />
        <StatCard title="العقود النشطة" value={data?.kpis.activeContracts ?? 0} description="العقود السارية خلال الفترة" icon={BriefcaseBusiness} tone="primary" />
        <StatCard title="البلاغات المفتوحة" value={data?.kpis.openIncidents ?? 0} trend={data?.kpis.openIncidents ? 'تحتاج متابعة' : 'لا توجد بلاغات مفتوحة'} trendTone={data?.kpis.openIncidents ? 'danger' : 'positive'} icon={TriangleAlert} tone={data?.kpis.openIncidents ? 'danger' : 'success'} />
        <StatCard title="الإيرادات" value={`${revenue.toLocaleString(getCurrentIntlLocale())} ر.س`} trend={revenue ? 'إيرادات مسجلة ضمن الفترة' : 'لا توجد إيرادات مسجلة'} trendTone={revenue ? 'neutral' : 'warning'} icon={Banknote} tone="info" empty={!revenue} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card">
          <div className="mb-4"><h2 className="card-title">اتجاه تغطية الخدمات</h2><p className="mt-1 text-xs muted">الورديات المجدولة خلال الفترة المحددة</p></div>
          <ChartState hasData={hasCoverage} note={hasCoverage ? 'يعرض الرسم القيم المسجلة فعليًا، ولا يحوّل الصفر إلى بيانات افتراضية.' : undefined}>
            <ReactApexChart type="area" height={320} options={areaOptions} series={[{ name: 'الورديات المجدولة', data: coverage.map((item: any) => item.planned) }]} />
          </ChartState>
        </section>

        <section className="card">
          <div className="mb-4 flex items-center gap-3"><div className="summary-icon summary-neutral"><FileBarChart2 size={24} /></div><div><h2 className="card-title">توزيع المؤشرات</h2><p className="text-xs muted">ملخص تشغيلي دلالي</p></div></div>
          <ChartState hasData={hasDistribution} emptyTitle="لا توجد مؤشرات قابلة للتوزيع" emptyDescription="أضف عقودًا أو حراسًا أو بلاغات ليظهر الرسم الدائري.">
            <ReactApexChart
              type="donut"
              height={290}
              options={{
                labels: ['حراس نشطون', 'إجازات', 'بلاغات مفتوحة', 'عقود نشطة'],
                colors: ['#28C76F', '#FF9F43', '#EA5455', '#7367F0'],
                legend: { position: 'bottom' },
                dataLabels: { enabled: false },
                theme: { mode: resolvedTheme === 'dark' ? 'dark' : 'light' },
                chart: { fontFamily: 'inherit' },
              }}
              series={donutSeries}
            />
          </ChartState>
        </section>
      </div>
    </>
  );
}
