import { Injectable, NotFoundException } from '@nestjs/common';
import { DocumentEntityType } from '@prisma/client';
import { chromium } from 'playwright';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PdfRendererService {
  constructor(private readonly prisma: PrismaService) {}

  async render(entityType: DocumentEntityType, entityId: string): Promise<Buffer> {
    const payload = await this.loadEntity(entityType, entityId);
    const html = this.buildHtml(entityType, payload);
    const browser = await chromium.launch({
      headless: process.env.PDF_BROWSER_HEADLESS !== 'false',
      executablePath: process.env.PDF_BROWSER_EXECUTABLE_PATH || undefined,
    });
    try {
      const page = await browser.newPage({ locale: 'ar-SA' });
      await page.setContent(html, { waitUntil: 'networkidle' });
      return Buffer.from(
        await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: { top: '14mm', right: '14mm', bottom: '16mm', left: '14mm' },
        }),
      );
    } finally {
      await browser.close();
    }
  }

  private async loadEntity(entityType: DocumentEntityType, entityId: string) {
    if (entityType === DocumentEntityType.QUOTATION) {
      const quotation = await this.prisma.quotation.findUnique({
        where: { id: entityId },
        include: { client: true, items: true, branch: true },
      });
      if (!quotation) throw new NotFoundException('Quotation not found.');
      return quotation;
    }

    if (entityType === DocumentEntityType.CONTRACT) {
      const contract = await this.prisma.contract.findUnique({
        where: { id: entityId },
        include: { client: true, branch: true, sites: { include: { site: true } } },
      });
      if (!contract) throw new NotFoundException('Contract not found.');
      return contract;
    }

    if ((entityType === DocumentEntityType.SALES_INVOICE || entityType === DocumentEntityType.PURCHASE_INVOICE)) {
      const invoice = await this.prisma.invoice.findUnique({
        where: { id: entityId },
        include: { client: true, branch: true, items: true },
      });
      if (!invoice) throw new NotFoundException('Invoice not found.');
      return invoice;
    }

    if (entityType === DocumentEntityType.SERVICE_CONFIRMATION) {
      const confirmation = await this.prisma.serviceConfirmation.findUnique({
        where: { id: entityId },
        include: { client: true, site: true, contract: { include: { branch: true } } },
      });
      if (!confirmation) throw new NotFoundException('Service confirmation not found.');
      return {
        ...confirmation,
        number: `SC-${confirmation.id.slice(0, 8).toUpperCase()}`,
        title: 'إثبات تنفيذ الخدمة',
        branch: confirmation.contract.branch,
        items: [
          { description: 'الحراس الفعليون', quantity: confirmation.actualGuards, unit: 'حارس', unitPrice: 0, lineTotal: 0 },
          { description: 'الورديات الفعلية', quantity: confirmation.actualShifts, unit: 'وردية', unitPrice: 0, lineTotal: 0 },
          { description: 'الساعات الإضافية', quantity: confirmation.overtimeHours, unit: 'ساعة', unitPrice: 0, lineTotal: 0 },
        ],
        notes: confirmation.clientFeedback,
      };
    }

    if (entityType === DocumentEntityType.SETTLEMENT) {
      const settlement = await this.prisma.settlement.findUnique({
        where: { id: entityId },
        include: { branch: true, provider: true, lines: { include: { worker: true } } },
      });
      if (!settlement) throw new NotFoundException('Settlement not found.');
      return {
        ...settlement,
        title: 'كشف تسوية مستحقات',
        client: settlement.provider ? { name: settlement.provider.name } : null,
        grandTotal: settlement.netAmount,
        taxTotal: 0,
        items: settlement.lines.map((line) => ({
          description: line.worker ? `${line.description} - ${line.worker.fullName}` : line.description,
          quantity: line.quantity,
          unit: 'وحدة',
          unitPrice: line.rate,
          lineTotal: line.amount,
        })),
      };
    }

    if (entityType === DocumentEntityType.PAYMENT || entityType === DocumentEntityType.RECEIPT) {
      const payment = await this.prisma.payment.findUnique({
        where: { id: entityId },
        include: { branch: true, invoice: { include: { client: true } } },
      });
      if (!payment) throw new NotFoundException('Payment not found.');
      return {
        ...payment,
        title: entityType === DocumentEntityType.RECEIPT ? 'سند قبض' : 'إيصال دفعة',
        client: payment.invoice?.client ?? null,
        status: 'PAID',
        subtotal: payment.amount,
        taxTotal: 0,
        grandTotal: payment.amount,
        notes: `طريقة الدفع: ${payment.method}${payment.reference ? ` — المرجع: ${payment.reference}` : ''}`,
        items: [{
          description: payment.invoice ? `دفعة على الفاتورة ${payment.invoice.number}` : 'دفعة مالية',
          quantity: 1,
          unit: 'دفعة',
          unitPrice: payment.amount,
          lineTotal: payment.amount,
        }],
      };
    }

    if (entityType === DocumentEntityType.CONTRACT_AMENDMENT) {
      const amendment = await this.prisma.contractAmendment.findUnique({
        where: { id: entityId },
        include: { contract: { include: { client: true, branch: true } } },
      });
      if (!amendment) throw new NotFoundException('Contract amendment not found.');
      return {
        ...amendment,
        branch: amendment.contract.branch,
        client: amendment.contract.client,
        title: amendment.title,
        subtotal: amendment.financialImpact,
        grandTotal: amendment.financialImpact,
        notes: amendment.reason,
        items: [{
          description: 'الأثر المالي للملحق',
          quantity: 1,
          unit: 'ملحق',
          unitPrice: amendment.financialImpact,
          lineTotal: amendment.financialImpact,
        }],
      };
    }

    throw new NotFoundException(`PDF template is not implemented for ${entityType}.`);
  }

  private buildHtml(entityType: DocumentEntityType, payload: any): string {
    const titles: Partial<Record<DocumentEntityType, string>> = {
      [DocumentEntityType.QUOTATION]: 'عرض سعر',
      [DocumentEntityType.CONTRACT]: 'عقد خدمات أمنية',
      [DocumentEntityType.CONTRACT_AMENDMENT]: 'ملحق عقد',
      [DocumentEntityType.SALES_INVOICE]: 'فاتورة مبيعات',
      [DocumentEntityType.PURCHASE_INVOICE]: 'فاتورة مشتريات',
      [DocumentEntityType.SERVICE_CONFIRMATION]: 'إثبات خدمة',
      [DocumentEntityType.SETTLEMENT]: 'تسوية مستحقات',
      [DocumentEntityType.RECEIPT]: 'سند قبض',
      [DocumentEntityType.PAYMENT]: 'إيصال دفعة',
    };
    const title = titles[entityType] ?? 'مستند';
    const items = payload.items ?? payload.sites?.map((item: any) => ({
      description: item.site?.name ?? 'موقع خدمة',
      quantity: item.requiredGuards,
      unit: 'حارس',
      unitPrice: item.unitRate ?? 0,
      lineTotal: Number(item.unitRate ?? 0) * Number(item.requiredGuards ?? 0),
    })) ?? [];
    const rows = items.map((item: any, index: number) => `
      <tr>
        <td>${index + 1}</td>
        <td>${this.escape(item.description)}</td>
        <td>${item.quantity}</td>
        <td>${this.escape(item.unit ?? '')}</td>
        <td>${this.money(item.unitPrice)}</td>
        <td>${this.money(item.lineTotal)}</td>
      </tr>`).join('');

    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #2f2b3d; margin: 0; font-size: 12px; line-height: 1.65; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #7367f0; padding-bottom: 14px; }
  .brand { font-size: 21px; font-weight: 700; color: #7367f0; }
  h1 { font-size: 22px; margin: 28px 0 6px; }
  .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 24px; background: #f8f7fa; border: 1px solid #ebe9f1; border-radius: 10px; padding: 14px; margin: 18px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 18px; }
  th { background: #7367f0; color: white; padding: 10px; }
  td { border-bottom: 1px solid #ebe9f1; padding: 10px; }
  .totals { margin-top: 18px; margin-right: auto; width: 45%; }
  .totals div { display: flex; justify-content: space-between; padding: 7px; }
  .grand { font-weight: 700; color: #7367f0; border-top: 2px solid #7367f0; }
  .footer { position: fixed; bottom: 0; left: 0; right: 0; color: #6e6b7b; font-size: 10px; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <div><div class="brand">${this.escape(payload.branch?.name ?? 'شركة الحراسات الأمنية')}</div><div>نظام إدارة الخدمات الأمنية</div></div>
    <div>${title}<br><strong>${this.escape(payload.number ?? '')}</strong></div>
  </div>
  <h1>${this.escape(payload.title ?? title)}</h1>
  <div class="meta">
    <div><strong>العميل:</strong> ${this.escape(payload.client?.name ?? '-')}</div>
    <div><strong>رقم المستند:</strong> ${this.escape(payload.number ?? '-')}</div>
    <div><strong>التاريخ:</strong> ${new Date(payload.issueDate ?? payload.paidAt ?? payload.createdAt ?? Date.now()).toLocaleDateString('ar-SA')}</div>
    <div><strong>الحالة:</strong> ${this.escape(payload.status ?? '-')}</div>
  </div>
  ${rows ? `<table><thead><tr><th>#</th><th>الوصف</th><th>الكمية</th><th>الوحدة</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
  <div class="totals">
    <div><span>قبل الضريبة</span><span>${this.money(payload.subtotal ?? payload.contractValue ?? 0)}</span></div>
    <div><span>الضريبة</span><span>${this.money(payload.taxTotal ?? 0)}</span></div>
    <div class="grand"><span>الإجمالي</span><span>${this.money(payload.grandTotal ?? payload.contractValue ?? 0)}</span></div>
  </div>
  <p><strong>الشروط والملاحظات</strong></p>
  <p>${this.escape(payload.terms ?? payload.notes ?? 'لا توجد ملاحظات إضافية.')}</p>
  <div class="footer">مستند مولّد إلكترونيًا بواسطة Security ERP</div>
</body>
</html>`;
  }

  private money(value: unknown): string {
    return `${Number(value ?? 0).toLocaleString('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;
  }

  private escape(value: unknown): string {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }
}
