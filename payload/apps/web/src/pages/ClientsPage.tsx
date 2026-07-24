import { zodResolver } from '@hookform/resolvers/zod';
import { ClientInputSchema, type ClientInput } from '@security-erp/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Eye, Mail, MapPin, Pencil, Phone, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api } from '../api/client';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { ActionButton } from '../components/ui/ActionButton';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordDetailsModal } from '../components/ui/RecordDetailsModal';
import { StatusBadge } from '../components/ui/StatusBadge';

const emptyClient: ClientInput = { name: '', legalName: '', taxNumber: '', email: '', phone: '', address: '', paymentTermsDays: 30 };

export function ClientsPage() {
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [selected, setSelected] = useState<any>();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['clients', query],
    queryFn: () => api.get('/clients', { params: { q: query } }).then((response) => response.data),
  });

  const form = useForm<ClientInput>({ resolver: zodResolver(ClientInputSchema), defaultValues: emptyClient });

  const save = useMutation({
    mutationFn: (values: ClientInput) => {
      const payload = { ...values, email: values.email || undefined, legalName: values.legalName || undefined, taxNumber: values.taxNumber || undefined, phone: values.phone || undefined, address: values.address || undefined };
      return editingId ? api.patch(`/clients/${editingId}`, payload) : api.post('/clients', payload);
    },
    onSuccess: () => {
      toast.success(editingId ? 'تم تحديث العميل.' : 'تم إنشاء العميل.');
      setFormOpen(false);
      setEditingId(undefined);
      form.reset(emptyClient);
      void queryClient.invalidateQueries({ queryKey: ['clients'] });
      void queryClient.invalidateQueries({ queryKey: ['clients-options'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message ?? 'تعذر حفظ العميل.'),
  });

  const openCreate = () => {
    setEditingId(undefined);
    form.reset(emptyClient);
    setFormOpen(true);
  };

  const loadClient = async (id: string) => {
    const response = await api.get(`/clients/${id}`);
    return response.data;
  };

  const showDetails = async (id: string) => {
    setDetailsOpen(true);
    setSelected(undefined);
    try { setSelected(await loadClient(id)); }
    catch (error: any) { setDetailsOpen(false); toast.error(error.response?.data?.message ?? 'تعذر تحميل تفاصيل العميل.'); }
  };

  const editClient = async (id: string) => {
    try {
      const client = await loadClient(id);
      setEditingId(id);
      form.reset({
        name: client.name ?? '', legalName: client.legalName ?? '', taxNumber: client.taxNumber ?? '', email: client.email ?? '', phone: client.phone ?? '', address: client.address ?? '', paymentTermsDays: client.paymentTermsDays ?? 30,
      });
      setFormOpen(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message ?? 'تعذر تحميل بيانات العميل للتعديل.');
    }
  };

  const rows = data?.data ?? [];
  const columns: DataTableColumn<any>[] = [
    { key: 'select', header: <input type="checkbox" aria-label="تحديد الكل" />, cell: () => <input type="checkbox" aria-label="تحديد السجل" /> },
    { key: 'client', header: 'العميل', cell: (client) => <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-500/10 text-primary-500"><Building2 size={20} /></div><div><div className="font-extrabold" style={{ color: 'var(--text-heading)' }}>{client.name}</div><div className="text-xs muted">{client.code}</div></div></div> },
    { key: 'contact', header: 'التواصل', cell: (client) => <div><div className="flex items-center gap-1"><Phone size={14} /> {client.phone ?? '-'}</div><div className="mt-1 flex items-center gap-1 text-xs muted"><Mail size={13} /> {client.email ?? '-'}</div></div> },
    { key: 'sites', header: 'المواقع', cell: (client) => <div className="flex items-center gap-1"><MapPin size={15} /> {client._count.sites}</div> },
    { key: 'contracts', header: 'العقود', cell: (client) => client._count.contracts },
    { key: 'terms', header: 'شروط السداد', cell: (client) => `${client.paymentTermsDays} يوم` },
    { key: 'status', header: 'الحالة', cell: (client) => <StatusBadge status={client.isActive ? 'ACTIVE' : 'INACTIVE'} label={client.isActive ? 'نشط' : 'غير نشط'} /> },
    { key: 'actions', header: 'الإجراءات', cell: (client) => <div className="action-group"><ActionButton label="عرض تفاصيل العميل" onAction={() => showDetails(client.id)}><Eye size={17} /></ActionButton><ActionButton label="تعديل العميل" onAction={() => editClient(client.id)}><Pencil size={17} /></ActionButton></div> },
  ];

  return (
    <>
      <PageHeader title="العملاء والمواقع" subtitle="إدارة العملاء ومواقع الخدمة وشروط السداد" action={<button type="button" className="btn-primary" onClick={openCreate} aria-label="إضافة عميل جديد"><Plus size={18} /> عميل جديد</button>} />
      <section className="card mb-6"><div className="relative max-w-md"><Search className="absolute top-1/2 -translate-y-1/2 muted rtl:right-3 ltr:left-3" size={18} /><input className="input rtl:pr-10 ltr:pl-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="بحث بالاسم أو الرقم..." /></div></section>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(client) => client.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={1040}
        emptyTitle="لا توجد بيانات عملاء"
        emptyDescription="أضف أول عميل ثم أنشئ مواقع الخدمة والعقود المرتبطة به."
        emptyAction={<button type="button" className="btn-primary" onClick={openCreate}><Plus size={17} /> إضافة عميل</button>}
        recordLabel="عميل"
      />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? 'تعديل العميل' : 'إضافة عميل جديد'}>
        <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="grid gap-4 sm:grid-cols-2">
          <label><span className="mb-2 block text-sm font-medium">اسم العميل *</span><input className="input" {...form.register('name')} />{form.formState.errors.name ? <small className="text-danger">{form.formState.errors.name.message}</small> : null}</label>
          <label><span className="mb-2 block text-sm font-medium">الاسم القانوني</span><input className="input" {...form.register('legalName')} /></label>
          <label><span className="mb-2 block text-sm font-medium">الرقم الضريبي</span><input className="input" {...form.register('taxNumber')} /></label>
          <label><span className="mb-2 block text-sm font-medium">البريد الإلكتروني</span><input className="input" {...form.register('email')} /></label>
          <label><span className="mb-2 block text-sm font-medium">رقم الهاتف</span><input className="input" {...form.register('phone')} /></label>
          <label><span className="mb-2 block text-sm font-medium">شروط السداد بالأيام</span><input type="number" className="input" {...form.register('paymentTermsDays', { valueAsNumber: true })} /></label>
          <label className="sm:col-span-2"><span className="mb-2 block text-sm font-medium">العنوان</span><textarea className="input min-h-24" {...form.register('address')} /></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setFormOpen(false)}>إلغاء</button><button className="btn-primary" disabled={save.isPending}>{editingId ? 'حفظ التعديلات' : 'حفظ العميل'}</button></div>
        </form>
      </Modal>

      <RecordDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="تفاصيل العميل"
        fields={!selected ? [{ label: 'الحالة', value: 'جارٍ التحميل...', wide: true }] : [
          { label: 'الاسم', value: selected.name }, { label: 'الكود', value: selected.code }, { label: 'الاسم القانوني', value: selected.legalName || '-' }, { label: 'الرقم الضريبي', value: selected.taxNumber || '-' }, { label: 'الهاتف', value: selected.phone || '-' }, { label: 'البريد الإلكتروني', value: selected.email || '-' }, { label: 'عدد المواقع', value: selected.sites?.length ?? 0 }, { label: 'عدد العقود', value: selected.contracts?.length ?? 0 }, { label: 'شروط السداد', value: `${selected.paymentTermsDays ?? 0} يوم` }, { label: 'العنوان', value: selected.address || '-', wide: true },
        ]}
      />
    </>
  );
}
