import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { DocumentEntityType, DocumentStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { SequencesService } from '../sequences/sequences.service';
import { PdfRendererService } from './pdf-renderer.service';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly sequences: SequencesService,
    private readonly renderer: PdfRendererService,
    @Optional()
    @InjectQueue('pdf')
    private readonly pdfQueue?: Queue,
  ) {}

  async requestPdf(
    branchId: string,
    createdById: string,
    entityType: DocumentEntityType,
    entityId: string,
  ) {
    await this.assertEntityInBranch(branchId, entityType, entityId);
    const version = await this.sequences.nextValue(
      branchId,
      `DOCUMENT:${entityType}:${entityId}`,
      'DOC',
    );
    const fileName = `${entityType.toLowerCase()}-${entityId}-v${version}.pdf`;
    const relationData = this.relationData(entityType, entityId);
    const useQueue = Boolean(this.pdfQueue);

    const document = await this.prisma.document.create({
      data: {
        branchId,
        createdById,
        entityType,
        entityId,
        version,
        fileName,
        status: useQueue ? DocumentStatus.QUEUED : DocumentStatus.PROCESSING,
        ...relationData,
      },
    });

    if (this.pdfQueue) {
      await this.pdfQueue.add(
        'generate',
        { documentId: document.id },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      );
      return document;
    }

    // Vercel/serverless mode: render in the current invocation because a
    // persistent BullMQ worker is not available.
    return this.processInline(document.id);
  }

  async renderPdfDirect(
    branchId: string,
    entityType: DocumentEntityType,
    entityId: string,
  ) {
    await this.assertEntityInBranch(branchId, entityType, entityId);
    const buffer = await this.renderer.render(entityType, entityId);
    return {
      buffer,
      fileName: `${entityType.toLowerCase()}-${entityId}.pdf`,
    };
  }

  async get(branchId: string, id: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, branchId },
    });
    if (!document) throw new NotFoundException('Document not found.');
    return document;
  }

  async getFile(branchId: string, id: string) {
    const document = await this.get(branchId, id);
    if (document.status !== DocumentStatus.READY || !document.storageKey) {
      throw new NotFoundException('The PDF is not ready.');
    }
    return {
      document,
      buffer: await this.storage.get(
        document.storageKey,
        document.storageDriver,
      ),
    };
  }

  private async processInline(documentId: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
    });
    if (!document) throw new NotFoundException('Document record not found.');

    try {
      const pdf = await this.renderer.render(
        document.entityType,
        document.entityId,
      );
      const stored = await this.storage.put(
        `documents/${document.fileName}`,
        pdf,
        'application/pdf',
      );
      return this.prisma.document.update({
        where: { id: document.id },
        data: {
          status: DocumentStatus.READY,
          storageKey: stored.key,
          storageDriver: stored.driver,
          checksum: stored.checksum,
          readyAt: new Date(),
          errorMessage: null,
        },
      });
    } catch (error) {
      await this.prisma.document.update({
        where: { id: document.id },
        data: {
          status: DocumentStatus.FAILED,
          errorMessage: error instanceof Error ? error.message : String(error),
        },
      });
      throw error;
    }
  }

  private async assertEntityInBranch(
    branchId: string,
    entityType: DocumentEntityType,
    entityId: string,
  ) {
    let found = false;
    if (entityType === DocumentEntityType.QUOTATION) {
      found = Boolean(
        await this.prisma.quotation.findFirst({
          where: { id: entityId, branchId },
          select: { id: true },
        }),
      );
    } else if (entityType === DocumentEntityType.CONTRACT) {
      found = Boolean(
        await this.prisma.contract.findFirst({
          where: { id: entityId, branchId },
          select: { id: true },
        }),
      );
    } else if (
      entityType === DocumentEntityType.SALES_INVOICE ||
      entityType === DocumentEntityType.PURCHASE_INVOICE
    ) {
      found = Boolean(
        await this.prisma.invoice.findFirst({
          where: { id: entityId, branchId },
          select: { id: true },
        }),
      );
    } else if (entityType === DocumentEntityType.SERVICE_CONFIRMATION) {
      found = Boolean(
        await this.prisma.serviceConfirmation.findFirst({
          where: { id: entityId, contract: { branchId } },
          select: { id: true },
        }),
      );
    } else if (entityType === DocumentEntityType.SETTLEMENT) {
      found = Boolean(
        await this.prisma.settlement.findFirst({
          where: { id: entityId, branchId },
          select: { id: true },
        }),
      );
    } else if (entityType === DocumentEntityType.CONTRACT_AMENDMENT) {
      found = Boolean(
        await this.prisma.contractAmendment.findFirst({
          where: { id: entityId, contract: { branchId } },
          select: { id: true },
        }),
      );
    } else if (
      entityType === DocumentEntityType.PAYMENT ||
      entityType === DocumentEntityType.RECEIPT
    ) {
      found = Boolean(
        await this.prisma.payment.findFirst({
          where: { id: entityId, branchId },
          select: { id: true },
        }),
      );
    }
    if (!found) {
      throw new NotFoundException(
        'The requested business record was not found in this branch.',
      );
    }
  }

  private relationData(
    entityType: DocumentEntityType,
    entityId: string,
  ) {
    if (entityType === DocumentEntityType.QUOTATION) {
      return { quotationId: entityId };
    }
    if (entityType === DocumentEntityType.CONTRACT) {
      return { contractId: entityId };
    }
    if (
      entityType === DocumentEntityType.SALES_INVOICE ||
      entityType === DocumentEntityType.PURCHASE_INVOICE
    ) {
      return { invoiceId: entityId };
    }
    if (entityType === DocumentEntityType.SERVICE_CONFIRMATION) {
      return { serviceConfirmationId: entityId };
    }
    if (entityType === DocumentEntityType.SETTLEMENT) {
      return { settlementId: entityId };
    }
    if (entityType === DocumentEntityType.CONTRACT_AMENDMENT) {
      return { contractAmendmentId: entityId };
    }
    return {};
  }
}
