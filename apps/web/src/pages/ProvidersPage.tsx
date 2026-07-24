import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { LocalizedDateField } from '../components/ui/LocalizedDateField';
import { StatusBadge } from '../components/ui/StatusBadge';
import { getCurrentIntlLocale } from '../utils/locale';

type ProviderForm = {
  name: string;
  legalName: string;
  taxNumber: string;
  licenseNo: string;
  licenseExpiry: string;
  email: string;
  phone: string;
  bankName: string;
  iban: string;
};

const providerFields: ReadonlyArray<readonly [keyof ProviderForm, string]> = [
  ['name', 'اسم الشركة *'],
  ['legalName', 'الاسم القانوني'],
  ['taxNumber', 'الرقم الضريبي'],
  ['licenseNo', 'رقم الترخيص'],
  ['email', 'البريد الإلكتروني'],
  ['phone', 'الهاتف'],
  ['bankName', 'اسم البنك'],
  ['iban', 'IBAN'],
];

const initialForm: ProviderForm = {
  name: '',
  legalName: '',
  taxNumber: '',
  licenseNo: '',
  licenseExpiry: '',
  email: '',
  phone: '',
  bankName: '',
  iban: '',
};

export function ProvidersPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ProviderForm>(initialForm);

  const { data: providers = [], isLoading } = useQuery({
    queryKey: ['providers'],
    queryFn: () => api.get('/providers').then((response) => response.data),
  });

  const create = useMutation({
    mutationFn: () =>
      api.post('/providers', {
        ...form,
        licenseExpiry: form.licenseExpiry || undefined,
        email: form.email || undefined,
      }),
    onSuccess: () => {
      toast.success('تم إنشاء شركة التوريد.');
      setForm(initialForm);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['providers'] });
    },
    onError: (error: any) =>
      toast.error(error.response?.data?.message ?? 'تعذر حفظ المورد.'),
  });

  const columns: DataTableColumn<any>[] = [
    {
      key: 'company',
      header: 'الشركة',
      cell: (provider) => (
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-500/10 p-3 text-primary-500">
            <Building2 size={20} />
          </div>
          <div>
            <div className="font-semibold" style={{ color: 'var(--text-heading)' }}>
              {provider.name}
            </div>
            <div className="text-xs muted">
              {provider.legalName ?? provider.taxNumber ?? '-'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'license',
      header: 'الرخصة',
      cell: (provider) => (
        <>
          <div className="flex items-center gap-1">
            <ShieldCheck size={15} />
            {provider.licenseNo ?? '-'}
          </div>
          <div className="text-xs muted">
            {provider.licenseExpiry
              ? new Date(provider.licenseExpiry).toLocaleDateString(getCurrentIntlLocale())
              : '-'}
          </div>
        </>
      ),
    },
    {
      key: 'contact',
      header: 'التواصل',
      cell: (provider) => (
        <>
          {provider.phone ?? '-'}
          <div className="text-xs muted">{provider.email ?? '-'}</div>
        </>
      ),
    },
    {
      key: 'workers',
      header: 'الحراس',
      cell: (provider) => provider._count?.workers ?? 0,
    },
    {
      key: 'settlements',
      header: 'التسويات',
      cell: (provider) => provider._count?.settlements ?? 0,
    },
    {
      key: 'bank',
      header: 'الحساب البنكي',
      cell: (provider) => (
        <>
          {provider.bankName ?? '-'}
          <div className="text-xs muted">{provider.iban ?? '-'}</div>
        </>
      ),
    },
    {
      key: 'status',
      header: 'الحالة',
      cell: (provider) => (
        <StatusBadge status={provider.isActive ? 'ACTIVE' : 'CANCELLED'} />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="شركات توريد الحراس"
        subtitle="الموردون المتخصصون والرخص والحراس والفواتير والتسويات"
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => setOpen(true)}
          >
            <Plus size={18} />
            شركة جديدة
          </button>
        }
      />

      <DataTable
        rows={providers}
        columns={columns}
        rowKey={(provider) => provider.id}
        isLoading={isLoading}
        pageSize={8}
        minWidth={980}
        recordLabel="شركة"
        emptyTitle="لا توجد شركات توريد"
        emptyDescription="أضف شركة توريد لربط الحراس والعقود والتسويات بها."
        emptyAction={(
          <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            <Plus size={17} />
            إضافة شركة
          </button>
        )}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="إضافة شركة توريد"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          {providerFields.map(([key, label]) => (
            <label key={key}>
              <span className="mb-2 block text-sm font-medium">{label}</span>
              <input
                required={key === 'name'}
                className="input"
                value={form[key]}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
              />
            </label>
          ))}

          <LocalizedDateField
            label="انتهاء الترخيص"
            value={form.licenseExpiry}
            onChange={(licenseExpiry) =>
              setForm((current) => ({ ...current, licenseExpiry }))
            }
          />

          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setOpen(false)}
            >
              إلغاء
            </button>
            <button className="btn-primary" disabled={create.isPending}>
              حفظ الشركة
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
