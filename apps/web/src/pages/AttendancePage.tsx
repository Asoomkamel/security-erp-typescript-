import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileSpreadsheet, ShieldAlert, Upload, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { LocalizedFileInput } from '../components/ui/LocalizedFileInput';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryCard } from '../components/ui/SummaryCard';
import { formatLocalizedDate, formatLocalizedDateTime } from '../utils/locale';

export function AttendancePage() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File>();
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [sourceSystem, setSourceSystem] = useState('نظام البصمة الخارجي');
  const { data: imports = [], isLoading } = useQuery({
    queryKey: ['attendance-imports'],
    queryFn: () => api.get('/attendance-imports').then((response) => response.data),
  });

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('اختر ملفًا أولًا.');
      const data = new FormData();
      data.append('file', file);
      data.append('periodStart', periodStart);
      data.append('periodEnd', periodEnd);
      data.append('sourceSystem', sourceSystem);
      return api.post('/attendance-imports', data);
    },
    onSuccess: (response) => {
      const errors = response.data.errorRows ?? 0;
      toast.success(errors ? `تم الرفع مع ${errors} أخطاء تحتاج مراجعة.` : 'تم رفع الملف والتحقق منه.');
      setFile(undefined);
      void queryClient.invalidateQueries({ queryKey: ['attendance-imports'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? error.message ?? 'تعذر رفع الملف.'),
  });

  const approve = useMutation({
    mutationFn: (id: string) => api.post(`/attendance-imports/${id}/approve`),
    onSuccess: () => { toast.success('تم اعتماد ملف الحضور.'); void queryClient.invalidateQueries({ queryKey: ['attendance-imports'] }); },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'لا يمكن الاعتماد قبل حل الأخطاء.'),
  });

  const summary = useMemo(() => ({
    total: imports.length,
    approved: imports.filter((item: any) => item.status === 'APPROVED').length,
    review: imports.filter((item: any) => item.status !== 'APPROVED' && Number(item.errorRows) === 0).length,
    errors: imports.filter((item: any) => Number(item.errorRows) > 0).length,
  }), [imports]);

  const downloadTemplate = () => {
    const content = 'employee_no,date,check_in,check_out,overtime_hours\nG-0001,2026-07-24,06:00,14:00,0\n';
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'attendance-import-template.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: 'file', header: 'الملف', cell: (item) => (
        <div className="flex items-center gap-2"><FileSpreadsheet size={18} className="text-primary-500" /><div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{item.fileName}</div><div className="text-xs muted">{formatLocalizedDateTime(item.createdAt)}</div></div></div>
      ),
    },
    { key: 'period', header: 'الفترة', cell: (item) => `${formatLocalizedDate(item.periodStart)} — ${formatLocalizedDate(item.periodEnd)}` },
    { key: 'source', header: 'المصدر', cell: (item) => item.sourceSystem ?? '-' },
    { key: 'rows', header: 'الصفوف', cell: (item) => item.totalRows },
    { key: 'valid', header: 'الصحيحة', cell: (item) => <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 size={15} />{item.validRows}</span> },
    { key: 'errors', header: 'الأخطاء', cell: (item) => <span className={`inline-flex items-center gap-1 ${item.errorRows ? 'text-danger' : 'text-success'}`}>{item.errorRows ? <XCircle size={15} /> : <CheckCircle2 size={15} />}{item.errorRows}</span> },
    { key: 'status', header: 'الحالة', cell: (item) => <StatusBadge status={item.status} /> },
    {
      key: 'action', header: 'الإجراء', cell: (item) => (
        <button className="btn-secondary px-3 py-2 text-xs" disabled={item.errorRows > 0 || item.status === 'APPROVED' || approve.isPending} onClick={() => approve.mutate(item.id)} aria-label="اعتماد ملف الحضور">اعتماد</button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="استيراد الحضور" subtitle="رفع ملفات البصمة الخارجية والتحقق منها واعتمادها دون تسجيل حضور مباشر داخل النظام" action={<button type="button" className="btn-secondary" onClick={downloadTemplate}><Download size={18} /> تنزيل القالب</button>} />

      <div className="summary-grid">
        <SummaryCard label="إجمالي الملفات" value={summary.total} icon={FileSpreadsheet} tone="neutral" />
        <SummaryCard label="ملفات معتمدة" value={summary.approved} icon={CheckCircle2} tone="positive" />
        <SummaryCard label="جاهزة للمراجعة" value={summary.review} icon={Upload} tone="warning" />
        <SummaryCard label="تحتوي أخطاء" value={summary.errors} icon={ShieldAlert} tone={summary.errors ? 'danger' : 'positive'} />
      </div>

      <section className="card mb-6">
        <div className="mb-5 flex items-center gap-3"><div className="summary-icon summary-neutral"><FileSpreadsheet size={24} /></div><div><h2 className="card-title">رفع ملف جديد</h2><p className="mt-1 text-xs muted">يدعم CSV وXLSX حتى 10MB. الحقول المطلوبة: employee_no وdate.</p></div></div>
        <div className="grid gap-4 lg:grid-cols-3">
          <LocalizedDateField label="بداية الفترة" value={periodStart} onChange={setPeriodStart} required />
          <LocalizedDateField label="نهاية الفترة" value={periodEnd} onChange={setPeriodEnd} required />
          <label className="field-block"><span className="field-label">مصدر الملف</span><input className="input" value={sourceSystem} onChange={(event) => setSourceSystem(event.target.value)} /></label>
          <div className="lg:col-span-3"><LocalizedFileInput label="ملف الحضور" file={file} onChange={setFile} required /></div>
        </div>
        <div className="mt-5 flex justify-end"><button className="btn-primary" disabled={!file || !periodStart || !periodEnd || upload.isPending} onClick={() => upload.mutate()}><Upload size={18} /> رفع وفحص الملف</button></div>
      </section>

      <DataTable
        rows={imports}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        pageSize={7}
        minWidth={980}
        emptyTitle="لم يتم رفع ملفات حضور بعد"
        emptyDescription="نزّل القالب، عبّئ بيانات نظام البصمة، ثم ارفع الملف للتحقق والاعتماد."
        emptyAction={<button type="button" className="btn-secondary" onClick={downloadTemplate}><Download size={17} /> تنزيل القالب</button>}
        recordLabel="ملف"
      />
    </>
  );
}
