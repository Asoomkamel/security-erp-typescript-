import { PrismaClient, Role, WorkerType, WorkerStatus, PaymentFrequency, QuotationStatus, ContractStatus, IncidentPriority, IncidentStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const branch = await prisma.branch.upsert({
    where: { code: 'RUH' },
    update: {},
    create: { code: 'RUH', name: 'الفرع الرئيسي - الرياض' },
  });

  const passwordHash = await argon2.hash('password');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@security-erp.local' },
    update: {},
    create: {
      branchId: branch.id,
      email: 'admin@security-erp.local',
      passwordHash,
      fullName: 'مدير النظام',
      role: Role.SUPER_ADMIN,
      preference: { create: {} },
    },
  });

  const client = await prisma.client.upsert({
    where: { branchId_code: { branchId: branch.id, code: 'CLI-001' } },
    update: {},
    create: {
      branchId: branch.id,
      code: 'CLI-001',
      name: 'شركة البوابة التجارية',
      legalName: 'شركة البوابة التجارية المحدودة',
      taxNumber: '310123456700003',
      email: 'finance@example.com',
      phone: '0110000000',
      address: 'الرياض، المملكة العربية السعودية',
    },
  });

  const site = await prisma.site.upsert({
    where: { clientId_code: { clientId: client.id, code: 'SITE-001' } },
    update: {},
    create: {
      clientId: client.id,
      code: 'SITE-001',
      name: 'المقر الرئيسي',
      address: 'طريق الملك فهد، الرياض',
      requiredGuards: 8,
      contactName: 'مسؤول الأمن',
      contactPhone: '0500000000',
    },
  });

  const worker = await prisma.worker.upsert({
    where: { branchId_employeeNo: { branchId: branch.id, employeeNo: 'G-0001' } },
    update: {},
    create: {
      branchId: branch.id,
      employeeNo: 'G-0001',
      fullName: 'سعد القحطاني',
      workerType: WorkerType.INTERNAL_GUARD,
      status: WorkerStatus.ACTIVE,
      paymentFrequency: PaymentFrequency.MONTHLY,
      payRate: 4500,
      phone: '0550000001',
      licenseNumber: 'SEC-10001',
      licenseExpiry: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
    },
  });

  const quotation = await prisma.quotation.upsert({
    where: { branchId_number_revision: { branchId: branch.id, number: 'QT-2026-0001', revision: 0 } },
    update: {},
    create: {
      branchId: branch.id,
      clientId: client.id,
      number: 'QT-2026-0001',
      title: 'عرض توفير خدمات حراسة أمنية',
      status: QuotationStatus.ACCEPTED,
      validUntil: new Date(new Date().setMonth(new Date().getMonth() + 1)),
      subtotal: 24000,
      taxTotal: 3600,
      grandTotal: 27600,
      notes: 'عرض تجريبي',
      terms: 'الدفع خلال 30 يومًا من تاريخ الفاتورة.',
      items: {
        create: [{
          description: 'خدمة حراسة أمنية للموقع الرئيسي',
          quantity: 8,
          unit: 'حارس/شهر',
          unitPrice: 3000,
          taxRate: 15,
          lineSubtotal: 24000,
          lineTax: 3600,
          lineTotal: 27600,
        }],
      },
    },
  });

  const contract = await prisma.contract.upsert({
    where: { branchId_number: { branchId: branch.id, number: 'CON-2026-0001' } },
    update: {},
    create: {
      branchId: branch.id,
      clientId: client.id,
      quotationId: quotation.id,
      number: 'CON-2026-0001',
      title: 'عقد خدمات الحراسة للمقر الرئيسي',
      status: ContractStatus.ACTIVE,
      startDate: new Date(),
      endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
      contractValue: 331200,
      terms: 'يتم تقديم كشف خدمة شهري واعتماده قبل الفوترة.',
      sites: {
        create: [{ siteId: site.id, requiredGuards: 8, shiftName: 'وردية يومية', hoursPerShift: 8, unitRate: 3000 }],
      },
    },
  });

  const scheduleStart = new Date(new Date().setHours(6, 0, 0, 0));
  const scheduleEnd = new Date(new Date().setHours(14, 0, 0, 0));
  const existingSchedule = await prisma.serviceSchedule.findFirst({
    where: { contractId: contract.id, siteId: site.id, workerId: worker.id },
  });
  if (!existingSchedule) {
    await prisma.serviceSchedule.create({
      data: {
        contractId: contract.id,
        siteId: site.id,
        workerId: worker.id,
        startsAt: scheduleStart,
        endsAt: scheduleEnd,
        shiftName: 'صباحية',
      },
    });
  }

  const currentYear = new Date().getFullYear();
  const sequenceSeeds = [
    { entityType: 'CLIENT', year: 0, prefix: 'CLI', current: 1 },
    { entityType: 'WORKER', year: 0, prefix: 'WRK', current: 1 },
    { entityType: `SITE:${client.id}`, year: 0, prefix: 'SITE', current: 1 },
    { entityType: 'QUOTATION', year: currentYear, prefix: 'QT', current: 1 },
    { entityType: 'CONTRACT', year: currentYear, prefix: 'CON', current: 1 },
    { entityType: 'INCIDENT', year: currentYear, prefix: 'INC', current: 1 },
  ];
  for (const sequence of sequenceSeeds) {
    await prisma.numberSequence.upsert({
      where: {
        branchId_entityType_year: {
          branchId: branch.id,
          entityType: sequence.entityType,
          year: sequence.year,
        },
      },
      update: { prefix: sequence.prefix },
      create: { branchId: branch.id, ...sequence },
    });
  }

  await prisma.incident.upsert({
    where: { branchId_number: { branchId: branch.id, number: 'INC-2026-0001' } },
    update: {},
    create: {
      branchId: branch.id,
      clientId: client.id,
      siteId: site.id,
      workerId: worker.id,
      createdById: admin.id,
      number: 'INC-2026-0001',
      title: 'ملاحظة على بوابة الدخول',
      description: 'تم تسجيل ازدحام عند بوابة الدخول أثناء فترة الذروة.',
      priority: IncidentPriority.MEDIUM,
      status: IncidentStatus.IN_REVIEW,
      timeline: { create: [{ eventType: 'CREATED', message: 'تم إنشاء البلاغ التجريبي.' }] },
    },
  });

  console.log('Seed completed. Admin: admin@security-erp.local / password');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
