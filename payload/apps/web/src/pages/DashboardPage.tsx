import { useQuery } from '@tanstack/react-query';
import ReactApexChart from 'react-apexcharts';
import { AlertTriangle, Banknote, BriefcaseBusiness, CalendarClock, ShieldCheck, UserRoundX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ApexOptions } from 'apexcharts';
import { api } from '../api/client';
import { ChartState } from '../components/ui/ChartState';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useResolvedTheme } from '../hooks/useResolvedTheme';
import { useUiStore } from '../stores/ui-store';
import { formatLocalizedDate, getCurrentIntlLocale } from '../utils/locale';

export function DashboardPage() {
  const navigate = useNavigate();
  const resolvedTheme = useResolvedTheme();
  const locale = useUiStore((state) => state.locale);
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.get('/dashboard/summary').then((response) => response.data),
  });

  const coverage = data?.coverage ?? [];
  const hasCoverage = coverage.some((item: any) => Number(item.planned) > 0 || Number(item.completed) > 0);
  const todayIso = new Date().toISOString().slice(0, 10);
  const includesToday = coverage.some((item: any) => String(item.date).slice(0, 10) === todayIso);

  const options: ApexOptions = {
    chart: { toolbar: { show: false }, background: 'transparent', fontFamily: 'inherit' },
    theme: { mode: resolvedTheme === 'dark' ? 'dark' : 'light' },
    colors: ['#7367F0', '#28C76F'],
    plotOptions: { bar: { borderRadius: 7, columnWidth: '48%' } },
    dataLabels: { enabled: false },
    grid: { borderColor: resolvedTheme === 'dark' ? '#465268' : '#ddd9e8', strokeDashArray: 4 },
    xaxis: { categories: coverage.map((item: any) => formatLocalizedDate(item.date, { month: '2-digit', day: '2-digit' })) },
    yaxis: { min: 0, forceNiceScale: true },
    legend: { position: 'top', horizontalAlign: locale === 'ar' ? 'right' : 'left' },
    tooltip: { shared: true, intersect: false },
  };
  const series = [
    { name: 'المجدول', data: coverage.map((item: any) => item.planned) },
    { name: 'المكتمل', data: coverage.map((item: any) => item.completed) },
  ];

  const incidentColumns: DataTableColumn<any>[] = [
    {
      key: 'incident', header: 'البلاغ', cell: (incident) => (
        <div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{incident.title}</div><div className="text-xs muted">{incident.number}</div></div>
      ),
    },
    {
      key: 'client', header: 'العميل / الموقع', cell: (incident) => (
        <div>{incident.client?.name ?? '-'}<div className="text-xs muted">{incident.site?.name ?? ''}</div></div>
      ),
    },
    { key: 'priority', header: 'الأولوية', cell: (incident) => <StatusBadge status={incident.priority} /> },
    { key: 'status', header: 'الحالة', cell: (incident) => <StatusBadge status={incident.status} /> },
    { key: 'date', header: 'التاريخ', cell: (incident) => formatLocalizedDate(incident.createdAt) },
  ];

  const revenue = Number(data?.kpis.monthlyRevenue ?? 0);
  const openIncidents = Number(data?.kpis.openIncidents ?? 0);

  return (
    <>
      <PageHeader title="لوحة التحكم" subtitle="نظرة تنفيذية على العقود والخدمات والموارد" />

      {isLoading ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => <div key={index} className="card h-36 animate-pulse" />)}
        </div>
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard title="الحراس النشطون" value={data?.kpis.activeGuards ?? 0} trend="جاهزون للخدمة" trendTone="positive" icon={ShieldCheck} tone="success" />
          <StatCard title="حراس في إجازة" value={data?.kpis.guardsOnLeave ?? 0} trend="يؤخذ في الاعتبار عند الجدولة" trendTone="warning" icon={UserRoundX} tone="warning" />
          <StatCard title="البلاغات المفتوحة" value={openIncidents} trend={openIncidents ? 'تحتاج متابعة تشغيلية' : 'لا توجد بلاغات مفتوحة'} trendTone={openIncidents ? 'danger' : 'positive'} icon={AlertTriangle} tone={openIncidents ? 'danger' : 'success'} />
          <StatCard title="إيرادات الشهر" value={`${revenue.toLocaleString(getCurrentIntlLocale())} ر.س`} trend={revenue ? 'بيانات مالية مسجلة' : 'لا توجد إيرادات مسجلة'} trendTone={revenue ? 'neutral' : 'warning'} icon={Banknote} tone="info" empty={!revenue} />
          <StatCard title="العقود النشطة" value={data?.kpis.activeContracts ?? 0} description="العقود السارية حاليًا" icon={BriefcaseBusiness} tone="primary" />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="card-title">تغطية الخدمات خلال الأسبوع</h2><p className="mt-1 text-xs muted">المجدول بالبنفسجي، والمكتمل بالأخضر</p></div>
            <div className="semantic-legend"><span className="legend-item"><span className="legend-dot legend-neutral" />المجدول</span><span className="legend-item"><span className="legend-dot legend-positive" />المكتمل</span></div>
          </div>
          <ChartState
            hasData={hasCoverage}
            note={includesToday ? 'بيانات اليوم الجاري جزئية وتتحدث مع اكتمال الورديات.' : undefined}
          >
            <ReactApexChart options={options} series={series} type="bar" height={310} />
          </ChartState>
        </section>

        <section className="card">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div><h2 className="card-title">العقود القريبة من التجديد</h2><p className="mt-1 text-xs muted">ترتيب حسب أقرب تاريخ انتهاء</p></div>
            <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => navigate('/contracts')}>عرض الكل</button>
          </div>
          <div className="space-y-3">
            {(data?.expiringContracts ?? []).map((contract: any) => (
              <button key={contract.id} type="button" onClick={() => navigate('/contracts')} className="flex w-full items-center justify-between rounded-xl border p-3 text-start transition hover:bg-primary-500/5" style={{ borderColor: 'var(--border)' }}>
                <div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{contract.title}</div><div className="mt-1 text-xs muted">{contract.client.name}</div></div>
                <div className="text-end"><StatusBadge status="PENDING" label="قريب" /><div className="mt-1 text-xs muted">{formatLocalizedDate(contract.endDate)}</div></div>
              </button>
            ))}
            {!data?.expiringContracts?.length ? (
              <EmptyState compact icon={CalendarClock} title="لا توجد تجديدات قريبة" description="العقود الحالية لا تنتهي ضمن فترة التنبيه المحددة." />
            ) : null}
          </div>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="card-title">آخر البلاغات والملاحظات</h2><p className="mt-1 text-xs muted">أحدث الحالات التي تحتاج متابعة</p></div><button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => navigate('/incidents')}>عرض لوحة البلاغات</button></div>
        <DataTable
          rows={data?.recentIncidents ?? []}
          columns={incidentColumns}
          rowKey={(incident) => incident.id}
          pageSize={6}
          emptyTitle="لا توجد بلاغات حديثة"
          emptyDescription="ستظهر البلاغات والملاحظات الجديدة هنا فور تسجيلها."
          minWidth={760}
          recordLabel="بلاغ"
        />
      </section>
    </>
  );
}
