import { z } from 'zod';

export const RoleSchema = z.enum([
  'SUPER_ADMIN',
  'ADMIN',
  'MANAGER',
  'HR',
  'ACCOUNTANT',
  'OPERATIONS',
  'VIEWER',
]);
export type Role = z.infer<typeof RoleSchema>;

export const ThemeSchema = z.enum(['light', 'dark', 'system']);
export const SidebarThemeSchema = z.enum(['light', 'dark', 'semi-dark']);
export const LocaleSchema = z.enum(['ar', 'en']);
export const DensitySchema = z.enum(['comfortable', 'compact']);

export const UserPreferencesSchema = z.object({
  locale: LocaleSchema.default('ar'),
  theme: ThemeSchema.default('light'),
  sidebarTheme: SidebarThemeSchema.default('semi-dark'),
  sidebarCollapsed: z.boolean().default(false),
  sidebarWidth: z.number().min(240).max(380).default(300),
  uiScale: z.number().min(0.95).max(1.3).default(1.05),
  density: DensitySchema.default('comfortable'),
  paperSize: z.enum(['A4', 'Letter']).default('A4'),
  printOrientation: z.enum(['portrait', 'landscape']).default('portrait'),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const WorkerTypeSchema = z.enum([
  'EMPLOYEE',
  'INTERNAL_GUARD',
  'EXTERNAL_GUARD',
  'SUPPLIER_GUARD',
]);
export type WorkerType = z.infer<typeof WorkerTypeSchema>;

export const PaymentFrequencySchema = z.enum([
  'HOURLY',
  'PER_SHIFT',
  'DAILY',
  'WEEKLY',
  'BIWEEKLY',
  'MONTHLY',
  'PER_TASK',
  'FIXED_CONTRACT',
]);
export type PaymentFrequency = z.infer<typeof PaymentFrequencySchema>;

export const QuotationStatusSchema = z.enum([
  'DRAFT',
  'INTERNAL_REVIEW',
  'SENT',
  'CLIENT_REVIEW',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
  'CONVERTED',
]);
export type QuotationStatus = z.infer<typeof QuotationStatusSchema>;

export const ContractStatusSchema = z.enum([
  'DRAFT',
  'PENDING_APPROVAL',
  'ACTIVE',
  'SUSPENDED',
  'EXPIRED',
  'CANCELLED',
  'RENEWED',
]);
export type ContractStatus = z.infer<typeof ContractStatusSchema>;

export const InvoiceStatusSchema = z.enum([
  'DRAFT',
  'ISSUED',
  'PARTIALLY_PAID',
  'PAID',
  'OVERDUE',
  'CANCELLED',
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const IncidentStatusSchema = z.enum([
  'NEW',
  'IN_REVIEW',
  'RESOLVED',
  'CLOSED',
]);
export type IncidentStatus = z.infer<typeof IncidentStatusSchema>;

export const IncidentPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export type IncidentPriority = z.infer<typeof IncidentPrioritySchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  rememberMe: z.boolean().optional().default(false),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const ClientInputSchema = z.object({
  name: z.string().min(2).max(200),
  legalName: z.string().max(200).optional(),
  taxNumber: z.string().max(30).optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(30).optional(),
  address: z.string().max(500).optional(),
  paymentTermsDays: z.number().int().min(0).max(365).default(30),
});
export type ClientInput = z.infer<typeof ClientInputSchema>;

export const WorkerInputSchema = z.object({
  fullName: z.string().min(2).max(200),
  nationalId: z.string().max(50).optional(),
  workerType: WorkerTypeSchema,
  paymentFrequency: PaymentFrequencySchema,
  payRate: z.number().nonnegative(),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional().or(z.literal('')),
  licenseNumber: z.string().max(80).optional(),
  licenseExpiry: z.string().optional(),
  providerId: z.string().uuid().optional().or(z.literal('')),
});
export type WorkerInput = z.infer<typeof WorkerInputSchema>;

export const QuotationItemInputSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().positive(),
  unit: z.string().min(1).max(40),
  unitPrice: z.number().nonnegative(),
  taxRate: z.number().min(0).max(100).default(15),
});

export const QuotationInputSchema = z.object({
  clientId: z.string().uuid(),
  title: z.string().min(2).max(200),
  validUntil: z.string(),
  notes: z.string().max(5000).optional(),
  terms: z.string().max(5000).optional(),
  items: z.array(QuotationItemInputSchema).min(1),
});
export type QuotationInput = z.infer<typeof QuotationInputSchema>;

export const IncidentInputSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(2).max(5000),
  priority: IncidentPrioritySchema,
  clientId: z.string().uuid().optional(),
  siteId: z.string().uuid().optional(),
  workerId: z.string().uuid().optional(),
});
export type IncidentInput = z.infer<typeof IncidentInputSchema>;

export type ApiError = {
  statusCode: number;
  message: string | string[];
  error?: string;
};

export type Paginated<T> = {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    pageCount: number;
  };
};
