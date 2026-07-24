import {
  ApprovalStatus,
  AttendanceImportStatus,
  ContractStatus,
  IncidentPriority,
  IncidentStatus,
  InvoiceStatus,
  InvoiceType,
  PaymentFrequency,
  Prisma,
  PrismaClient,
  QuotationStatus,
  Role,
  ScheduleStatus,
  ServiceConfirmationStatus,
  SettlementStatus,
  WorkerStatus,
  WorkerType,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();
const DEFAULT_PASSWORD = 'password';

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function atTime(date: Date, hour: number, minute = 0): Date {
  const result = new Date(date);
  result.setHours(hour, minute, 0, 0);
  return result;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

function money(value: number | string): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

async function upsertUser(params: {
  id: string;
  branchId: string;
  email: string;
  fullName: string;
  role: Role;
  passwordHash: string;
  locale?: 'ar' | 'en';
}) {
  const user = await prisma.user.upsert({
    where: { email: params.email },
    update: {
      branchId: params.branchId,
      fullName: params.fullName,
      role: params.role,
      isActive: true,
    },
    create: {
      id: params.id,
      branchId: params.branchId,
      email: params.email,
      passwordHash: params.passwordHash,
      fullName: params.fullName,
      role: params.role,
      isActive: true,
    },
  });

  await prisma.userPreference.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      locale: params.locale ?? 'ar',
      theme: 'light',
      sidebarTheme: 'semi-dark',
      sidebarCollapsed: false,
      sidebarWidth: 300,
      uiScale: 1.05,
      density: 'comfortable',
      paperSize: 'A4',
      printOrientation: 'portrait',
    },
  });

  return user;
}

async function seedBranches() {
  const riyadh = await prisma.branch.upsert({
    where: { code: 'RUH' },
    update: { name: 'الفرع الرئيسي - الرياض', isActive: true },
    create: {
      id: 'seed-branch-ruh',
      code: 'RUH',
      name: 'الفرع الرئيسي - الرياض',
      isActive: true,
    },
  });

  const jeddah = await prisma.branch.upsert({
    where: { code: 'JED' },
    update: { name: 'فرع جدة', isActive: true },
    create: {
      id: 'seed-branch-jed',
      code: 'JED',
      name: 'فرع جدة',
      isActive: true,
    },
  });

  return { riyadh, jeddah };
}

async function seedUsers(riyadhId: string, jeddahId: string) {
  const passwordHash = await argon2.hash(DEFAULT_PASSWORD);

  const admin = await upsertUser({
    id: 'seed-user-admin',
    branchId: riyadhId,
    email: 'admin@security-erp.local',
    fullName: 'مدير النظام',
    role: Role.SUPER_ADMIN,
    passwordHash,
  });

  const manager = await upsertUser({
    id: 'seed-user-manager',
    branchId: riyadhId,
    email: 'manager@security-erp.local',
    fullName: 'مدير العمليات',
    role: Role.MANAGER,
    passwordHash,
  });

  const operations = await upsertUser({
    id: 'seed-user-operations',
    branchId: riyadhId,
    email: 'operations@security-erp.local',
    fullName: 'مسؤول التشغيل',
    role: Role.OPERATIONS,
    passwordHash,
  });

  await upsertUser({
    id: 'seed-user-hr',
    branchId: riyadhId,
    email: 'hr@security-erp.local',
    fullName: 'مسؤول الموارد البشرية',
    role: Role.HR,
    passwordHash,
  });

  await upsertUser({
    id: 'seed-user-accountant',
    branchId: riyadhId,
    email: 'accountant@security-erp.local',
    fullName: 'المحاسب',
    role: Role.ACCOUNTANT,
    passwordHash,
  });

  await upsertUser({
    id: 'seed-user-jeddah-manager',
    branchId: jeddahId,
    email: 'jeddah.manager@security-erp.local',
    fullName: 'مدير فرع جدة',
    role: Role.MANAGER,
    passwordHash,
  });

  return { admin, manager, operations };
}

async function seedClientsAndSites(riyadhId: string, jeddahId: string) {
  const commercial = await prisma.client.upsert({
    where: { branchId_code: { branchId: riyadhId, code: 'CLI-001' } },
    update: {
      name: 'شركة البوابة التجارية',
      isActive: true,
    },
    create: {
      id: 'seed-client-commercial',
      branchId: riyadhId,
      code: 'CLI-001',
      name: 'شركة البوابة التجارية',
      legalName: 'شركة البوابة التجارية المحدودة',
      taxNumber: '310123456700003',
      email: 'finance@gate.example',
      phone: '0110000001',
      address: 'طريق الملك فهد، الرياض',
      paymentTermsDays: 30,
      creditLimit: money(500000),
      isActive: true,
    },
  });

  const hospital = await prisma.client.upsert({
    where: { branchId_code: { branchId: riyadhId, code: 'CLI-002' } },
    update: { name: 'مستشفى السلامة', isActive: true },
    create: {
      id: 'seed-client-hospital',
      branchId: riyadhId,
      code: 'CLI-002',
      name: 'مستشفى السلامة',
      legalName: 'شركة مستشفى السلامة الطبية',
      taxNumber: '310987654300003',
      email: 'accounts@salamah.example',
      phone: '0110000002',
      address: 'حي العليا، الرياض',
      paymentTermsDays: 45,
      creditLimit: money(750000),
      isActive: true,
    },
  });

  const residential = await prisma.client.upsert({
    where: { branchId_code: { branchId: riyadhId, code: 'CLI-003' } },
    update: { name: 'مجمع الواحة السكني', isActive: true },
    create: {
      id: 'seed-client-residential',
      branchId: riyadhId,
      code: 'CLI-003',
      name: 'مجمع الواحة السكني',
      legalName: 'شركة الواحة لإدارة العقارات',
      taxNumber: '310246813500003',
      email: 'management@oasis.example',
      phone: '0110000003',
      address: 'حي النرجس، الرياض',
      paymentTermsDays: 30,
      creditLimit: money(300000),
      isActive: true,
    },
  });

  const jeddahClient = await prisma.client.upsert({
    where: { branchId_code: { branchId: jeddahId, code: 'CLI-JED-001' } },
    update: { name: 'مركز البحر الأحمر للأعمال', isActive: true },
    create: {
      id: 'seed-client-jeddah',
      branchId: jeddahId,
      code: 'CLI-JED-001',
      name: 'مركز البحر الأحمر للأعمال',
      legalName: 'شركة مركز البحر الأحمر للأعمال',
      taxNumber: '311111111100003',
      email: 'finance@redsea.example',
      phone: '0120000001',
      address: 'طريق الكورنيش، جدة',
      paymentTermsDays: 30,
      creditLimit: money(400000),
      isActive: true,
    },
  });

  const gateHq = await prisma.site.upsert({
    where: { clientId_code: { clientId: commercial.id, code: 'SITE-001' } },
    update: { name: 'المقر الرئيسي', requiredGuards: 8, isActive: true },
    create: {
      id: 'seed-site-gate-hq',
      clientId: commercial.id,
      code: 'SITE-001',
      name: 'المقر الرئيسي',
      address: 'طريق الملك فهد، الرياض',
      contactName: 'خالد المطيري',
      contactPhone: '0500000001',
      requiredGuards: 8,
      instructions: 'تشديد الرقابة على البوابة الرئيسية وتسجيل الزوار.',
      isActive: true,
    },
  });

  const gateWarehouse = await prisma.site.upsert({
    where: { clientId_code: { clientId: commercial.id, code: 'SITE-002' } },
    update: { name: 'المستودع المركزي', requiredGuards: 4, isActive: true },
    create: {
      id: 'seed-site-gate-warehouse',
      clientId: commercial.id,
      code: 'SITE-002',
      name: 'المستودع المركزي',
      address: 'المدينة الصناعية الثانية، الرياض',
      contactName: 'سلمان العتيبي',
      contactPhone: '0500000002',
      requiredGuards: 4,
      instructions: 'فحص مركبات التوريد ومطابقة أذونات الدخول.',
      isActive: true,
    },
  });

  const hospitalMain = await prisma.site.upsert({
    where: { clientId_code: { clientId: hospital.id, code: 'HOSP-001' } },
    update: { name: 'المبنى الرئيسي', requiredGuards: 12, isActive: true },
    create: {
      id: 'seed-site-hospital-main',
      clientId: hospital.id,
      code: 'HOSP-001',
      name: 'المبنى الرئيسي',
      address: 'حي العليا، الرياض',
      contactName: 'مدير الأمن والسلامة',
      contactPhone: '0500000003',
      requiredGuards: 12,
      instructions: 'تسهيل حركة المرضى ومنع الوقوف في مسارات الطوارئ.',
      isActive: true,
    },
  });

  const oasisMain = await prisma.site.upsert({
    where: { clientId_code: { clientId: residential.id, code: 'OASIS-001' } },
    update: { name: 'بوابة المجمع الرئيسية', requiredGuards: 6, isActive: true },
    create: {
      id: 'seed-site-oasis-main',
      clientId: residential.id,
      code: 'OASIS-001',
      name: 'بوابة المجمع الرئيسية',
      address: 'حي النرجس، الرياض',
      contactName: 'مشرف المجمع',
      contactPhone: '0500000004',
      requiredGuards: 6,
      instructions: 'التحقق من تصاريح الزوار والمقاولين.',
      isActive: true,
    },
  });

  const redSeaMain = await prisma.site.upsert({
    where: { clientId_code: { clientId: jeddahClient.id, code: 'JED-SITE-001' } },
    update: { name: 'برج الأعمال', requiredGuards: 5, isActive: true },
    create: {
      id: 'seed-site-redsea-main',
      clientId: jeddahClient.id,
      code: 'JED-SITE-001',
      name: 'برج الأعمال',
      address: 'طريق الكورنيش، جدة',
      contactName: 'إدارة المبنى',
      contactPhone: '0500000005',
      requiredGuards: 5,
      instructions: 'تنظيم دخول الزوار ومراقبة مواقف السيارات.',
      isActive: true,
    },
  });

  return {
    clients: { commercial, hospital, residential, jeddahClient },
    sites: { gateHq, gateWarehouse, hospitalMain, oasisMain, redSeaMain },
  };
}

async function seedProviders(riyadhId: string) {
  const najd = await prisma.guardProvider.upsert({
    where: { id: 'seed-provider-najd' },
    update: { name: 'مؤسسة درع نجد للحراسات', isActive: true },
    create: {
      id: 'seed-provider-najd',
      branchId: riyadhId,
      name: 'مؤسسة درع نجد للحراسات',
      legalName: 'مؤسسة درع نجد للحراسات الأمنية',
      taxNumber: '310555555500003',
      licenseNo: 'SEC-PROV-1001',
      licenseExpiry: addMonths(new Date(), 18),
      email: 'contracts@najdshield.example',
      phone: '0112000001',
      bankName: 'مصرف الراجحي',
      iban: 'SA0380000000608010167519',
      isActive: true,
    },
  });

  const gulf = await prisma.guardProvider.upsert({
    where: { id: 'seed-provider-gulf' },
    update: { name: 'شركة أمان الخليج', isActive: true },
    create: {
      id: 'seed-provider-gulf',
      branchId: riyadhId,
      name: 'شركة أمان الخليج',
      legalName: 'شركة أمان الخليج للخدمات الأمنية',
      taxNumber: '310666666600003',
      licenseNo: 'SEC-PROV-1002',
      licenseExpiry: addMonths(new Date(), 10),
      email: 'finance@gulfaman.example',
      phone: '0112000002',
      bankName: 'البنك الأهلي السعودي',
      iban: 'SA4410000001234567891234',
      isActive: true,
    },
  });

  return { najd, gulf };
}

async function seedWorkers(params: {
  riyadhId: string;
  jeddahId: string;
  najdId: string;
  gulfId: string;
}) {
  const definitions = [
    {
      id: 'seed-worker-001', branchId: params.riyadhId, employeeNo: 'G-0001', fullName: 'سعد القحطاني',
      workerType: WorkerType.INTERNAL_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 4500, phone: '0550000001',
      nationalId: '1010000001', licenseNumber: 'SEC-10001', licenseExpiry: addMonths(new Date(), 14),
      bankName: 'مصرف الراجحي', iban: 'SA1000000000000000000001',
    },
    {
      id: 'seed-worker-002', branchId: params.riyadhId, employeeNo: 'G-0002', fullName: 'محمد الدوسري',
      workerType: WorkerType.INTERNAL_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 4700, phone: '0550000002',
      nationalId: '1010000002', licenseNumber: 'SEC-10002', licenseExpiry: addMonths(new Date(), 8),
      bankName: 'البنك الأهلي السعودي', iban: 'SA1000000000000000000002',
    },
    {
      id: 'seed-worker-003', branchId: params.riyadhId, employeeNo: 'G-0003', fullName: 'ناصر العتيبي',
      workerType: WorkerType.INTERNAL_GUARD, status: WorkerStatus.ON_LEAVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 4400, phone: '0550000003',
      nationalId: '1010000003', licenseNumber: 'SEC-10003', licenseExpiry: addMonths(new Date(), 5),
      bankName: 'بنك الرياض', iban: 'SA1000000000000000000003',
    },
    {
      id: 'seed-worker-004', branchId: params.riyadhId, employeeNo: 'EXT-0001', fullName: 'عبدالله الحربي',
      workerType: WorkerType.EXTERNAL_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.PER_SHIFT, payRate: 220, phone: '0550000004',
      nationalId: '1010000004', licenseNumber: 'SEC-20001', licenseExpiry: addMonths(new Date(), 11),
      bankName: 'مصرف الإنماء', iban: 'SA1000000000000000000004',
    },
    {
      id: 'seed-worker-005', branchId: params.riyadhId, employeeNo: 'EXT-0002', fullName: 'تركي الشمري',
      workerType: WorkerType.EXTERNAL_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.DAILY, payRate: 260, phone: '0550000005',
      nationalId: '1010000005', licenseNumber: 'SEC-20002', licenseExpiry: addMonths(new Date(), 7),
      bankName: 'البنك العربي الوطني', iban: 'SA1000000000000000000005',
    },
    {
      id: 'seed-worker-006', branchId: params.riyadhId, providerId: params.najdId, employeeNo: 'SUP-0001', fullName: 'فيصل العنزي',
      workerType: WorkerType.SUPPLIER_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 3900, phone: '0550000006',
      nationalId: '1010000006', licenseNumber: 'SEC-30001', licenseExpiry: addMonths(new Date(), 12),
    },
    {
      id: 'seed-worker-007', branchId: params.riyadhId, providerId: params.najdId, employeeNo: 'SUP-0002', fullName: 'ماجد الغامدي',
      workerType: WorkerType.SUPPLIER_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 3900, phone: '0550000007',
      nationalId: '1010000007', licenseNumber: 'SEC-30002', licenseExpiry: addMonths(new Date(), 9),
    },
    {
      id: 'seed-worker-008', branchId: params.riyadhId, providerId: params.gulfId, employeeNo: 'SUP-0003', fullName: 'خالد الزهراني',
      workerType: WorkerType.SUPPLIER_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 4100, phone: '0550000008',
      nationalId: '1010000008', licenseNumber: 'SEC-30003', licenseExpiry: addMonths(new Date(), 16),
    },
    {
      id: 'seed-worker-009', branchId: params.jeddahId, employeeNo: 'JED-G-0001', fullName: 'أحمد الثقفي',
      workerType: WorkerType.INTERNAL_GUARD, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 4600, phone: '0550000009',
      nationalId: '1010000009', licenseNumber: 'SEC-JED-1001', licenseExpiry: addMonths(new Date(), 13),
    },
    {
      id: 'seed-worker-010', branchId: params.riyadhId, employeeNo: 'EMP-0001', fullName: 'مشرف العمليات الميدانية',
      workerType: WorkerType.EMPLOYEE, status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY, payRate: 7200, phone: '0550000010',
      nationalId: '1010000010', licenseNumber: null, licenseExpiry: null,
    },
  ] as const;

  const workers: Record<string, { id: string }> = {};

  for (const item of definitions) {
    const worker = await prisma.worker.upsert({
      where: { branchId_employeeNo: { branchId: item.branchId, employeeNo: item.employeeNo } },
      update: {
        providerId: 'providerId' in item ? item.providerId : null,
        fullName: item.fullName,
        workerType: item.workerType,
        status: item.status,
        paymentFrequency: item.paymentFrequency,
        payRate: money(item.payRate),
        phone: item.phone,
        nationalId: item.nationalId,
        licenseNumber: item.licenseNumber,
        licenseExpiry: item.licenseExpiry,
        bankName: 'bankName' in item ? item.bankName : null,
        iban: 'iban' in item ? item.iban : null,
      },
      create: {
        id: item.id,
        branchId: item.branchId,
        providerId: 'providerId' in item ? item.providerId : null,
        employeeNo: item.employeeNo,
        fullName: item.fullName,
        nationalId: item.nationalId,
        workerType: item.workerType,
        status: item.status,
        paymentFrequency: item.paymentFrequency,
        payRate: money(item.payRate),
        phone: item.phone,
        licenseNumber: item.licenseNumber,
        licenseExpiry: item.licenseExpiry,
        bankName: 'bankName' in item ? item.bankName : null,
        iban: 'iban' in item ? item.iban : null,
      },
    });

    workers[item.employeeNo] = worker;
  }

  return workers;
}

async function seedQuotationsAndContracts(params: {
  branchId: string;
  commercialClientId: string;
  hospitalClientId: string;
  residentialClientId: string;
  gateHqId: string;
  gateWarehouseId: string;
  hospitalMainId: string;
  oasisMainId: string;
}) {
  const year = new Date().getFullYear();

  const commercialQuotation = await prisma.quotation.upsert({
    where: {
      branchId_number_revision: {
        branchId: params.branchId,
        number: `QT-${year}-0001`,
        revision: 0,
      },
    },
    update: {
      status: QuotationStatus.CONVERTED,
      title: 'عرض توفير خدمات حراسة أمنية للمقر والمستودع',
    },
    create: {
      id: 'seed-quotation-commercial',
      branchId: params.branchId,
      clientId: params.commercialClientId,
      number: `QT-${year}-0001`,
      revision: 0,
      title: 'عرض توفير خدمات حراسة أمنية للمقر والمستودع',
      status: QuotationStatus.CONVERTED,
      validUntil: addDays(new Date(), 30),
      currency: 'SAR',
      subtotal: money(42000),
      taxTotal: money(6300),
      grandTotal: money(48300),
      notes: 'عرض تجريبي شامل لخدمتين.',
      terms: 'الدفع خلال 30 يومًا من تاريخ الفاتورة.',
      acceptedAt: addDays(new Date(), -40),
      convertedAt: addDays(new Date(), -35),
      items: {
        create: [
          {
            id: 'seed-qitem-commercial-1',
            description: 'خدمة حراسة للمقر الرئيسي',
            quantity: money(8),
            unit: 'حارس/شهر',
            unitPrice: money(3500),
            taxRate: money(15),
            lineSubtotal: money(28000),
            lineTax: money(4200),
            lineTotal: money(32200),
          },
          {
            id: 'seed-qitem-commercial-2',
            description: 'خدمة حراسة للمستودع المركزي',
            quantity: money(4),
            unit: 'حارس/شهر',
            unitPrice: money(3500),
            taxRate: money(15),
            lineSubtotal: money(14000),
            lineTax: money(2100),
            lineTotal: money(16100),
          },
        ],
      },
    },
  });

  const hospitalQuotation = await prisma.quotation.upsert({
    where: {
      branchId_number_revision: {
        branchId: params.branchId,
        number: `QT-${year}-0002`,
        revision: 0,
      },
    },
    update: { status: QuotationStatus.CONVERTED },
    create: {
      id: 'seed-quotation-hospital',
      branchId: params.branchId,
      clientId: params.hospitalClientId,
      number: `QT-${year}-0002`,
      revision: 0,
      title: 'عرض خدمات الأمن والسلامة للمستشفى',
      status: QuotationStatus.CONVERTED,
      validUntil: addDays(new Date(), 45),
      currency: 'SAR',
      subtotal: money(51600),
      taxTotal: money(7740),
      grandTotal: money(59340),
      notes: 'يشمل مشرف وردية واثني عشر حارسًا.',
      terms: 'الفوترة شهرية بعد اعتماد إثبات الخدمة.',
      acceptedAt: addDays(new Date(), -25),
      convertedAt: addDays(new Date(), -20),
      items: {
        create: [
          {
            id: 'seed-qitem-hospital-1',
            description: 'تغطية أمنية للمبنى الرئيسي',
            quantity: money(12),
            unit: 'حارس/شهر',
            unitPrice: money(4300),
            taxRate: money(15),
            lineSubtotal: money(51600),
            lineTax: money(7740),
            lineTotal: money(59340),
          },
        ],
      },
    },
  });

  await prisma.quotation.upsert({
    where: {
      branchId_number_revision: {
        branchId: params.branchId,
        number: `QT-${year}-0003`,
        revision: 0,
      },
    },
    update: { status: QuotationStatus.SENT },
    create: {
      id: 'seed-quotation-residential',
      branchId: params.branchId,
      clientId: params.residentialClientId,
      number: `QT-${year}-0003`,
      revision: 0,
      title: 'عرض حراسة بوابات المجمع السكني',
      status: QuotationStatus.SENT,
      validUntil: addDays(new Date(), 20),
      currency: 'SAR',
      subtotal: money(21000),
      taxTotal: money(3150),
      grandTotal: money(24150),
      notes: 'العرض قيد مراجعة العميل.',
      terms: 'الأسعار صالحة لمدة 20 يومًا.',
      items: {
        create: [
          {
            id: 'seed-qitem-residential-1',
            description: 'تغطية بوابة المجمع الرئيسية',
            quantity: money(6),
            unit: 'حارس/شهر',
            unitPrice: money(3500),
            taxRate: money(15),
            lineSubtotal: money(21000),
            lineTax: money(3150),
            lineTotal: money(24150),
          },
        ],
      },
    },
  });

  const commercialContract = await prisma.contract.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `CON-${year}-0001` } },
    update: { status: ContractStatus.ACTIVE, title: 'عقد حراسة المقر والمستودع' },
    create: {
      id: 'seed-contract-commercial',
      branchId: params.branchId,
      clientId: params.commercialClientId,
      quotationId: commercialQuotation.id,
      number: `CON-${year}-0001`,
      title: 'عقد حراسة المقر والمستودع',
      status: ContractStatus.ACTIVE,
      startDate: addMonths(new Date(), -2),
      endDate: addMonths(new Date(), 10),
      billingCycle: 'MONTHLY',
      currency: 'SAR',
      contractValue: money(579600),
      terms: 'اعتماد كشف الخدمة الشهري قبل إصدار الفاتورة.',
      approvedAt: addDays(new Date(), -50),
    },
  });

  const hospitalContract = await prisma.contract.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `CON-${year}-0002` } },
    update: { status: ContractStatus.ACTIVE, title: 'عقد الأمن والسلامة للمستشفى' },
    create: {
      id: 'seed-contract-hospital',
      branchId: params.branchId,
      clientId: params.hospitalClientId,
      quotationId: hospitalQuotation.id,
      number: `CON-${year}-0002`,
      title: 'عقد الأمن والسلامة للمستشفى',
      status: ContractStatus.ACTIVE,
      startDate: addMonths(new Date(), -1),
      endDate: addMonths(new Date(), 11),
      billingCycle: 'MONTHLY',
      currency: 'SAR',
      contractValue: money(712080),
      terms: 'تغطية مستمرة على مدار الساعة مع تقارير شهرية.',
      approvedAt: addDays(new Date(), -30),
    },
  });

  const expiringContract = await prisma.contract.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `CON-${year}-0003` } },
    update: { status: ContractStatus.ACTIVE },
    create: {
      id: 'seed-contract-residential',
      branchId: params.branchId,
      clientId: params.residentialClientId,
      number: `CON-${year}-0003`,
      title: 'عقد حراسة مجمع الواحة السكني',
      status: ContractStatus.ACTIVE,
      startDate: addMonths(new Date(), -11),
      endDate: addDays(new Date(), 42),
      billingCycle: 'MONTHLY',
      currency: 'SAR',
      contractValue: money(289800),
      terms: 'تجديد العقد بعد تقييم الأداء وموافقة العميل.',
      approvedAt: addMonths(new Date(), -11),
    },
  });

  const contractSites = [
    {
      contractId: commercialContract.id,
      siteId: params.gateHqId,
      id: 'seed-contract-site-commercial-hq',
      requiredGuards: 8,
      shiftName: 'ورديتان يوميًا',
      hoursPerShift: money(8),
      unitRate: money(3500),
    },
    {
      contractId: commercialContract.id,
      siteId: params.gateWarehouseId,
      id: 'seed-contract-site-commercial-warehouse',
      requiredGuards: 4,
      shiftName: 'وردية يومية',
      hoursPerShift: money(8),
      unitRate: money(3500),
    },
    {
      contractId: hospitalContract.id,
      siteId: params.hospitalMainId,
      id: 'seed-contract-site-hospital',
      requiredGuards: 12,
      shiftName: 'ثلاث ورديات يوميًا',
      hoursPerShift: money(8),
      unitRate: money(4300),
    },
    {
      contractId: expiringContract.id,
      siteId: params.oasisMainId,
      id: 'seed-contract-site-oasis',
      requiredGuards: 6,
      shiftName: 'ورديتان يوميًا',
      hoursPerShift: money(8),
      unitRate: money(3500),
    },
  ];

  for (const item of contractSites) {
    await prisma.contractSite.upsert({
      where: { contractId_siteId: { contractId: item.contractId, siteId: item.siteId } },
      update: {
        requiredGuards: item.requiredGuards,
        shiftName: item.shiftName,
        hoursPerShift: item.hoursPerShift,
        unitRate: item.unitRate,
      },
      create: item,
    });
  }

  await prisma.contractAmendment.upsert({
    where: {
      contractId_number: {
        contractId: commercialContract.id,
        number: 'AMD-001',
      },
    },
    update: { status: ApprovalStatus.APPROVED },
    create: {
      id: 'seed-amendment-commercial-001',
      contractId: commercialContract.id,
      number: 'AMD-001',
      title: 'زيادة التغطية في فترات نهاية الأسبوع',
      effectiveDate: startOfMonth(new Date()),
      financialImpact: money(18000),
      status: ApprovalStatus.APPROVED,
      reason: 'زيادة حركة الزوار في نهاية الأسبوع.',
      details: {
        additionalGuards: 2,
        days: ['THURSDAY', 'FRIDAY'],
        billing: 'MONTHLY',
      },
      approvedAt: addDays(new Date(), -10),
    },
  });

  return { commercialContract, hospitalContract, expiringContract };
}

async function seedSchedules(params: {
  commercialContractId: string;
  hospitalContractId: string;
  gateHqId: string;
  gateWarehouseId: string;
  hospitalMainId: string;
  workers: Record<string, { id: string }>;
}) {
  const today = new Date();
  const assignments = [
    { employeeNo: 'G-0001', contractId: params.commercialContractId, siteId: params.gateHqId, shiftName: 'صباحية', startHour: 6 },
    { employeeNo: 'G-0002', contractId: params.commercialContractId, siteId: params.gateHqId, shiftName: 'مسائية', startHour: 14 },
    { employeeNo: 'EXT-0001', contractId: params.commercialContractId, siteId: params.gateWarehouseId, shiftName: 'صباحية', startHour: 7 },
    { employeeNo: 'SUP-0001', contractId: params.hospitalContractId, siteId: params.hospitalMainId, shiftName: 'صباحية', startHour: 6 },
    { employeeNo: 'SUP-0002', contractId: params.hospitalContractId, siteId: params.hospitalMainId, shiftName: 'مسائية', startHour: 14 },
    { employeeNo: 'SUP-0003', contractId: params.hospitalContractId, siteId: params.hospitalMainId, shiftName: 'ليلية', startHour: 22 },
  ];

  for (let dayOffset = -6; dayOffset <= 6; dayOffset += 1) {
    const day = addDays(today, dayOffset);
    const dateKey = day.toISOString().slice(0, 10);

    for (const assignment of assignments) {
      const worker = params.workers[assignment.employeeNo];
      if (!worker) continue;

      const startsAt = atTime(day, assignment.startHour);
      const endsAt = addDays(atTime(day, (assignment.startHour + 8) % 24), assignment.startHour >= 16 ? 1 : 0);
      const status = dayOffset < 0 ? ScheduleStatus.COMPLETED : ScheduleStatus.CONFIRMED;
      const id = `seed-schedule-${assignment.employeeNo}-${dateKey}-${assignment.startHour}`;

      await prisma.serviceSchedule.upsert({
        where: { id },
        update: {
          startsAt,
          endsAt,
          status,
          workerId: worker.id,
          contractId: assignment.contractId,
          siteId: assignment.siteId,
          shiftName: assignment.shiftName,
        },
        create: {
          id,
          contractId: assignment.contractId,
          siteId: assignment.siteId,
          workerId: worker.id,
          startsAt,
          endsAt,
          shiftName: assignment.shiftName,
          status,
          isReplacement: assignment.employeeNo === 'EXT-0001' && dayOffset === 1,
          notes: dayOffset === 1 && assignment.employeeNo === 'EXT-0001' ? 'تغطية بديلة لحارس في إجازة.' : null,
        },
      });
    }
  }
}

async function seedAttendance(branchId: string, workers: Record<string, { id: string }>) {
  const periodStart = startOfMonth(addMonths(new Date(), -1));
  const periodEnd = endOfMonth(addMonths(new Date(), -1));

  const attendanceImport = await prisma.attendanceImport.upsert({
    where: { id: 'seed-attendance-import-001' },
    update: {
      status: AttendanceImportStatus.APPROVED,
      totalRows: 12,
      validRows: 12,
      errorRows: 0,
    },
    create: {
      id: 'seed-attendance-import-001',
      branchId,
      fileName: 'attendance-initial-data.xlsx',
      sourceSystem: 'نظام البصمة الخارجي',
      periodStart,
      periodEnd,
      status: AttendanceImportStatus.APPROVED,
      totalRows: 12,
      validRows: 12,
      errorRows: 0,
      validationLog: { message: 'تم التحقق من جميع السجلات بنجاح.' },
      approvedAt: addDays(new Date(), -3),
    },
  });

  const employeeNumbers = ['G-0001', 'G-0002', 'G-0003', 'EMP-0001'];
  let counter = 1;

  for (const employeeNo of employeeNumbers) {
    const worker = workers[employeeNo];
    if (!worker) continue;

    for (const dayOfMonth of [3, 4, 5]) {
      const workDate = new Date(periodStart.getFullYear(), periodStart.getMonth(), dayOfMonth);
      const checkIn = atTime(workDate, 7, employeeNo === 'G-0002' ? 10 : 0);
      const checkOut = atTime(workDate, 15, employeeNo === 'G-0002' ? 20 : 0);
      const id = `seed-attendance-record-${counter.toString().padStart(3, '0')}`;

      await prisma.attendanceRecord.upsert({
        where: { id },
        update: {
          workerId: worker.id,
          employeeNo,
          workDate,
          checkIn,
          checkOut,
        },
        create: {
          id,
          attendanceImportId: attendanceImport.id,
          workerId: worker.id,
          employeeNo,
          workDate,
          checkIn,
          checkOut,
          regularHours: money(8),
          overtimeHours: money(employeeNo === 'EMP-0001' ? 1 : 0),
          absenceDays: money(0),
          rawData: { source: 'INITIAL_SEED', verified: true },
        },
      });

      counter += 1;
    }
  }

  return attendanceImport;
}

async function seedConfirmationsAndEvaluations(params: {
  commercialContractId: string;
  hospitalContractId: string;
  commercialClientId: string;
  hospitalClientId: string;
  gateHqId: string;
  hospitalMainId: string;
  workers: Record<string, { id: string }>;
}) {
  const previousMonth = addMonths(new Date(), -1);
  const periodStart = startOfMonth(previousMonth);
  const periodEnd = endOfMonth(previousMonth);

  const commercialConfirmation = await prisma.serviceConfirmation.upsert({
    where: { id: 'seed-confirmation-commercial-001' },
    update: { status: ServiceConfirmationStatus.APPROVED },
    create: {
      id: 'seed-confirmation-commercial-001',
      contractId: params.commercialContractId,
      clientId: params.commercialClientId,
      siteId: params.gateHqId,
      periodStart,
      periodEnd,
      status: ServiceConfirmationStatus.APPROVED,
      scheduledGuards: 8,
      actualGuards: 8,
      scheduledShifts: 62,
      actualShifts: 61,
      overtimeHours: money(16),
      deductions: money(350),
      clientContact: 'خالد المطيري',
      clientFeedback: 'الخدمة جيدة مع ملاحظة بسيطة على تبديل وردية واحدة.',
      approvedAt: addDays(new Date(), -5),
    },
  });

  const hospitalConfirmation = await prisma.serviceConfirmation.upsert({
    where: { id: 'seed-confirmation-hospital-001' },
    update: { status: ServiceConfirmationStatus.IN_REVIEW },
    create: {
      id: 'seed-confirmation-hospital-001',
      contractId: params.hospitalContractId,
      clientId: params.hospitalClientId,
      siteId: params.hospitalMainId,
      periodStart,
      periodEnd,
      status: ServiceConfirmationStatus.IN_REVIEW,
      scheduledGuards: 12,
      actualGuards: 12,
      scheduledShifts: 93,
      actualShifts: 92,
      overtimeHours: money(24),
      deductions: money(0),
      clientContact: 'مدير الأمن والسلامة',
      clientFeedback: 'بانتظار اعتماد الإدارة المالية للمستشفى.',
    },
  });

  const evaluations = [
    { id: 'seed-evaluation-001', employeeNo: 'G-0001', confirmationId: commercialConfirmation.id, scores: [5, 5, 5, 4, 5], comments: 'التزام ممتاز وحسن تعامل.' },
    { id: 'seed-evaluation-002', employeeNo: 'G-0002', confirmationId: commercialConfirmation.id, scores: [4, 5, 4, 5, 4], comments: 'أداء جيد مع حاجة بسيطة لتحسين سرعة الاستجابة.' },
    { id: 'seed-evaluation-003', employeeNo: 'SUP-0001', confirmationId: hospitalConfirmation.id, scores: [5, 4, 5, 5, 5], comments: 'أداء ممتاز في منطقة الطوارئ.' },
    { id: 'seed-evaluation-004', employeeNo: 'SUP-0002', confirmationId: hospitalConfirmation.id, scores: [4, 4, 4, 4, 4], comments: 'أداء مستقر.' },
  ] as const;

  for (const evaluation of evaluations) {
    const worker = params.workers[evaluation.employeeNo];
    if (!worker) continue;

    const [punctuality, appearance, conduct, instructionCompliance, responsiveness] = evaluation.scores;
    const overall = Array.from(evaluation.scores).reduce((sum: number, value) => sum + value, 0) / evaluation.scores.length;

    await prisma.guardEvaluation.upsert({
      where: { id: evaluation.id },
      update: {
        comments: evaluation.comments,
        overallRating: money(overall),
      },
      create: {
        id: evaluation.id,
        serviceConfirmationId: evaluation.confirmationId,
        workerId: worker.id,
        evaluationDate: addDays(new Date(), -4),
        punctuality,
        appearance,
        conduct,
        instructionCompliance,
        responsiveness,
        overallRating: money(overall),
        comments: evaluation.comments,
        replacementRequested: false,
      },
    });
  }

  return { commercialConfirmation, hospitalConfirmation };
}

async function seedSettlements(params: {
  branchId: string;
  najdId: string;
  workers: Record<string, { id: string }>;
}) {
  const year = new Date().getFullYear();
  const previousMonth = addMonths(new Date(), -1);
  const periodStart = startOfMonth(previousMonth);
  const periodEnd = endOfMonth(previousMonth);

  const supplierSettlement = await prisma.settlement.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `SET-${year}-0001` } },
    update: { status: SettlementStatus.APPROVED },
    create: {
      id: 'seed-settlement-provider-001',
      branchId: params.branchId,
      providerId: params.najdId,
      number: `SET-${year}-0001`,
      periodStart,
      periodEnd,
      status: SettlementStatus.APPROVED,
      currency: 'SAR',
      subtotal: money(7800),
      deductions: money(200),
      netAmount: money(7600),
      paidAmount: money(0),
      approvedAt: addDays(new Date(), -2),
    },
  });

  const supplierLines = [
    { id: 'seed-settlement-line-001', employeeNo: 'SUP-0001', description: 'استحقاق شهر كامل', quantity: 1, rate: 3900, amount: 3900 },
    { id: 'seed-settlement-line-002', employeeNo: 'SUP-0002', description: 'استحقاق شهر كامل', quantity: 1, rate: 3900, amount: 3900 },
  ];

  for (const line of supplierLines) {
    await prisma.settlementLine.upsert({
      where: { id: line.id },
      update: { amount: money(line.amount), rate: money(line.rate) },
      create: {
        id: line.id,
        settlementId: supplierSettlement.id,
        workerId: params.workers[line.employeeNo]?.id,
        description: line.description,
        quantity: money(line.quantity),
        rate: money(line.rate),
        amount: money(line.amount),
      },
    });
  }

  const externalSettlement = await prisma.settlement.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `SET-${year}-0002` } },
    update: { status: SettlementStatus.PAID },
    create: {
      id: 'seed-settlement-external-001',
      branchId: params.branchId,
      number: `SET-${year}-0002`,
      periodStart,
      periodEnd,
      status: SettlementStatus.PAID,
      currency: 'SAR',
      subtotal: money(3960),
      deductions: money(0),
      netAmount: money(3960),
      paidAmount: money(3960),
      approvedAt: addDays(new Date(), -6),
    },
  });

  await prisma.settlementLine.upsert({
    where: { id: 'seed-settlement-line-003' },
    update: { amount: money(3960) },
    create: {
      id: 'seed-settlement-line-003',
      settlementId: externalSettlement.id,
      workerId: params.workers['EXT-0001']?.id,
      description: '18 وردية معتمدة',
      quantity: money(18),
      rate: money(220),
      amount: money(3960),
    },
  });

  return { supplierSettlement, externalSettlement };
}

async function seedInvoicesAndPayments(params: {
  branchId: string;
  commercialClientId: string;
  hospitalClientId: string;
  commercialContractId: string;
  hospitalContractId: string;
  commercialConfirmationId: string;
  hospitalConfirmationId: string;
}) {
  const year = new Date().getFullYear();
  const previousMonth = addMonths(new Date(), -1);
  const periodStart = startOfMonth(previousMonth);
  const periodEnd = endOfMonth(previousMonth);

  const commercialInvoice = await prisma.invoice.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `INV-${year}-0001` } },
    update: { status: InvoiceStatus.PAID, paidAmount: money(48300) },
    create: {
      id: 'seed-invoice-commercial-001',
      branchId: params.branchId,
      clientId: params.commercialClientId,
      contractId: params.commercialContractId,
      serviceConfirmationId: params.commercialConfirmationId,
      type: InvoiceType.SALES,
      number: `INV-${year}-0001`,
      status: InvoiceStatus.PAID,
      issueDate: addDays(new Date(), -12),
      dueDate: addDays(new Date(), 18),
      servicePeriodStart: periodStart,
      servicePeriodEnd: periodEnd,
      currency: 'SAR',
      subtotal: money(42000),
      taxTotal: money(6300),
      grandTotal: money(48300),
      paidAmount: money(48300),
      notes: 'فاتورة خدمات الحراسة للمقر والمستودع.',
      items: {
        create: [
          {
            id: 'seed-invoice-item-commercial-1',
            description: 'خدمات الحراسة الشهرية',
            quantity: money(1),
            unit: 'شهر',
            unitPrice: money(42000),
            taxRate: money(15),
            lineSubtotal: money(42000),
            lineTax: money(6300),
            lineTotal: money(48300),
          },
        ],
      },
    },
  });

  await prisma.invoice.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `INV-${year}-0002` } },
    update: { status: InvoiceStatus.ISSUED },
    create: {
      id: 'seed-invoice-hospital-001',
      branchId: params.branchId,
      clientId: params.hospitalClientId,
      contractId: params.hospitalContractId,
      serviceConfirmationId: params.hospitalConfirmationId,
      type: InvoiceType.SALES,
      number: `INV-${year}-0002`,
      status: InvoiceStatus.ISSUED,
      issueDate: addDays(new Date(), -3),
      dueDate: addDays(new Date(), 42),
      servicePeriodStart: periodStart,
      servicePeriodEnd: periodEnd,
      currency: 'SAR',
      subtotal: money(51600),
      taxTotal: money(7740),
      grandTotal: money(59340),
      paidAmount: money(0),
      notes: 'بانتظار اعتماد إثبات الخدمة النهائي.',
      items: {
        create: [
          {
            id: 'seed-invoice-item-hospital-1',
            description: 'خدمات الأمن والسلامة الشهرية',
            quantity: money(1),
            unit: 'شهر',
            unitPrice: money(51600),
            taxRate: money(15),
            lineSubtotal: money(51600),
            lineTax: money(7740),
            lineTotal: money(59340),
          },
        ],
      },
    },
  });

  await prisma.invoice.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `PINV-${year}-0001` } },
    update: { status: InvoiceStatus.ISSUED },
    create: {
      id: 'seed-purchase-invoice-001',
      branchId: params.branchId,
      type: InvoiceType.PURCHASE,
      number: `PINV-${year}-0001`,
      status: InvoiceStatus.ISSUED,
      issueDate: addDays(new Date(), -6),
      dueDate: addDays(new Date(), 24),
      currency: 'SAR',
      subtotal: money(7600),
      taxTotal: money(1140),
      grandTotal: money(8740),
      paidAmount: money(0),
      notes: 'فاتورة خدمات حراس موردين.',
      items: {
        create: [
          {
            id: 'seed-purchase-invoice-item-1',
            description: 'توريد حارسين أمنيين',
            quantity: money(2),
            unit: 'حارس/شهر',
            unitPrice: money(3800),
            taxRate: money(15),
            lineSubtotal: money(7600),
            lineTax: money(1140),
            lineTotal: money(8740),
          },
        ],
      },
    },
  });

  await prisma.payment.upsert({
    where: { branchId_number: { branchId: params.branchId, number: `RCPT-${year}-0001` } },
    update: { amount: money(48300), invoiceId: commercialInvoice.id },
    create: {
      id: 'seed-payment-commercial-001',
      branchId: params.branchId,
      invoiceId: commercialInvoice.id,
      number: `RCPT-${year}-0001`,
      paidAt: addDays(new Date(), -2),
      amount: money(48300),
      method: 'BANK_TRANSFER',
      reference: 'TRX-DEMO-10001',
      notes: 'تحصيل كامل للفاتورة التجريبية.',
    },
  });
}

async function seedIncidents(params: {
  branchId: string;
  commercialClientId: string;
  hospitalClientId: string;
  gateHqId: string;
  hospitalMainId: string;
  adminId: string;
  managerId: string;
  workers: Record<string, { id: string }>;
}) {
  const year = new Date().getFullYear();

  const incidents = [
    {
      id: 'seed-incident-001',
      number: `INC-${year}-0001`,
      clientId: params.commercialClientId,
      siteId: params.gateHqId,
      workerId: params.workers['G-0001']?.id,
      assignedToId: params.managerId,
      title: 'ملاحظة على بوابة الدخول',
      description: 'تم تسجيل ازدحام عند بوابة الدخول أثناء فترة الذروة.',
      priority: IncidentPriority.MEDIUM,
      status: IncidentStatus.IN_REVIEW,
      resolvedAt: null,
    },
    {
      id: 'seed-incident-002',
      number: `INC-${year}-0002`,
      clientId: params.hospitalClientId,
      siteId: params.hospitalMainId,
      workerId: params.workers['SUP-0001']?.id,
      assignedToId: params.managerId,
      title: 'تعطل مؤقت في بوابة الطوارئ',
      description: 'تعطل قارئ البطاقة وتم تطبيق خطة الدخول اليدوية مؤقتًا.',
      priority: IncidentPriority.HIGH,
      status: IncidentStatus.NEW,
      resolvedAt: null,
    },
    {
      id: 'seed-incident-003',
      number: `INC-${year}-0003`,
      clientId: params.commercialClientId,
      siteId: params.gateHqId,
      workerId: params.workers['G-0002']?.id,
      assignedToId: params.managerId,
      title: 'بلاغ فقدان بطاقة زائر',
      description: 'تم إيقاف البطاقة وإصدار بطاقة مؤقتة وفق الإجراء المعتمد.',
      priority: IncidentPriority.LOW,
      status: IncidentStatus.RESOLVED,
      resolvedAt: addDays(new Date(), -1),
    },
  ];

  for (const incident of incidents) {
    const record = await prisma.incident.upsert({
      where: { branchId_number: { branchId: params.branchId, number: incident.number } },
      update: {
        title: incident.title,
        description: incident.description,
        priority: incident.priority,
        status: incident.status,
        assignedToId: incident.assignedToId,
        resolvedAt: incident.resolvedAt,
      },
      create: {
        id: incident.id,
        branchId: params.branchId,
        clientId: incident.clientId,
        siteId: incident.siteId,
        workerId: incident.workerId,
        createdById: params.adminId,
        assignedToId: incident.assignedToId,
        number: incident.number,
        title: incident.title,
        description: incident.description,
        priority: incident.priority,
        status: incident.status,
        occurredAt: addDays(new Date(), -2),
        resolvedAt: incident.resolvedAt,
      },
    });

    await prisma.incidentTimeline.upsert({
      where: { id: `${incident.id}-timeline-created` },
      update: { message: 'تم إنشاء البلاغ وإسناده للمراجعة.' },
      create: {
        id: `${incident.id}-timeline-created`,
        incidentId: record.id,
        eventType: 'CREATED',
        message: 'تم إنشاء البلاغ وإسناده للمراجعة.',
        metadata: { seeded: true },
      },
    });

    if (incident.status === IncidentStatus.RESOLVED) {
      await prisma.incidentTimeline.upsert({
        where: { id: `${incident.id}-timeline-resolved` },
        update: { message: 'تمت معالجة البلاغ وإغلاق الإجراء التصحيحي.' },
        create: {
          id: `${incident.id}-timeline-resolved`,
          incidentId: record.id,
          eventType: 'RESOLVED',
          message: 'تمت معالجة البلاغ وإغلاق الإجراء التصحيحي.',
          metadata: { seeded: true },
        },
      });
    }
  }
}

async function seedSequences(branchId: string, clientIds: string[]) {
  const year = new Date().getFullYear();
  const sequences = [
    { entityType: 'CLIENT', year: 0, prefix: 'CLI', current: 3 },
    { entityType: 'WORKER', year: 0, prefix: 'WRK', current: 10 },
    { entityType: 'QUOTATION', year, prefix: 'QT', current: 3 },
    { entityType: 'CONTRACT', year, prefix: 'CON', current: 3 },
    { entityType: 'INCIDENT', year, prefix: 'INC', current: 3 },
    { entityType: 'INVOICE', year, prefix: 'INV', current: 2 },
    { entityType: 'PURCHASE_INVOICE', year, prefix: 'PINV', current: 1 },
    { entityType: 'PAYMENT', year, prefix: 'RCPT', current: 1 },
    { entityType: 'SETTLEMENT', year, prefix: 'SET', current: 2 },
  ];

  for (const [index, clientId] of clientIds.entries()) {
    sequences.push({ entityType: `SITE:${clientId}`, year: 0, prefix: 'SITE', current: index === 0 ? 2 : 1 });
  }

  for (const sequence of sequences) {
    await prisma.numberSequence.upsert({
      where: {
        branchId_entityType_year: {
          branchId,
          entityType: sequence.entityType,
          year: sequence.year,
        },
      },
      update: {
        prefix: sequence.prefix,
        current: { set: sequence.current },
      },
      create: {
        branchId,
        entityType: sequence.entityType,
        year: sequence.year,
        prefix: sequence.prefix,
        current: sequence.current,
      },
    });
  }
}

async function seedAuditLog(params: {
  branchId: string;
  adminId: string;
}) {
  await prisma.auditLog.upsert({
    where: { id: 'seed-audit-initial-data' },
    update: { newValues: { version: '1.0.0', rerun: true } },
    create: {
      id: 'seed-audit-initial-data',
      branchId: params.branchId,
      userId: params.adminId,
      action: 'SEED_INITIAL_DATA',
      entityType: 'SYSTEM',
      entityId: 'INITIAL_DATA',
      newValues: {
        version: '1.0.0',
        description: 'تمت إضافة البيانات التجريبية الأولية دون حذف البيانات الموجودة.',
      },
      ipAddress: '127.0.0.1',
      userAgent: 'Prisma Seed Script',
    },
  });
}

async function main() {
  console.log('Starting Security ERP initial data seed...');

  const { riyadh, jeddah } = await seedBranches();
  const { admin, manager } = await seedUsers(riyadh.id, jeddah.id);

  const { clients, sites } = await seedClientsAndSites(riyadh.id, jeddah.id);
  const providers = await seedProviders(riyadh.id);
  const workers = await seedWorkers({
    riyadhId: riyadh.id,
    jeddahId: jeddah.id,
    najdId: providers.najd.id,
    gulfId: providers.gulf.id,
  });

  const contracts = await seedQuotationsAndContracts({
    branchId: riyadh.id,
    commercialClientId: clients.commercial.id,
    hospitalClientId: clients.hospital.id,
    residentialClientId: clients.residential.id,
    gateHqId: sites.gateHq.id,
    gateWarehouseId: sites.gateWarehouse.id,
    hospitalMainId: sites.hospitalMain.id,
    oasisMainId: sites.oasisMain.id,
  });

  await seedSchedules({
    commercialContractId: contracts.commercialContract.id,
    hospitalContractId: contracts.hospitalContract.id,
    gateHqId: sites.gateHq.id,
    gateWarehouseId: sites.gateWarehouse.id,
    hospitalMainId: sites.hospitalMain.id,
    workers,
  });

  await seedAttendance(riyadh.id, workers);

  const confirmations = await seedConfirmationsAndEvaluations({
    commercialContractId: contracts.commercialContract.id,
    hospitalContractId: contracts.hospitalContract.id,
    commercialClientId: clients.commercial.id,
    hospitalClientId: clients.hospital.id,
    gateHqId: sites.gateHq.id,
    hospitalMainId: sites.hospitalMain.id,
    workers,
  });

  await seedSettlements({
    branchId: riyadh.id,
    najdId: providers.najd.id,
    workers,
  });

  await seedInvoicesAndPayments({
    branchId: riyadh.id,
    commercialClientId: clients.commercial.id,
    hospitalClientId: clients.hospital.id,
    commercialContractId: contracts.commercialContract.id,
    hospitalContractId: contracts.hospitalContract.id,
    commercialConfirmationId: confirmations.commercialConfirmation.id,
    hospitalConfirmationId: confirmations.hospitalConfirmation.id,
  });

  await seedIncidents({
    branchId: riyadh.id,
    commercialClientId: clients.commercial.id,
    hospitalClientId: clients.hospital.id,
    gateHqId: sites.gateHq.id,
    hospitalMainId: sites.hospitalMain.id,
    adminId: admin.id,
    managerId: manager.id,
    workers,
  });

  await seedSequences(riyadh.id, [
    clients.commercial.id,
    clients.hospital.id,
    clients.residential.id,
  ]);

  await seedAuditLog({ branchId: riyadh.id, adminId: admin.id });

  console.log('');
  console.log('Security ERP initial data seed completed successfully.');
  console.log('Demo password for newly created users: password');
  console.log('Accounts:');
  console.log('  admin@security-erp.local');
  console.log('  manager@security-erp.local');
  console.log('  operations@security-erp.local');
  console.log('  hr@security-erp.local');
  console.log('  accountant@security-erp.local');
  console.log('  jeddah.manager@security-erp.local');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
