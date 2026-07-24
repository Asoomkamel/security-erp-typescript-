import { Processor, WorkerHost } from '@nestjs/bullmq';
import { DocumentStatus } from '@prisma/client';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { PdfRendererService } from './pdf-renderer.service';

@Processor('pdf')
export class PdfProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly renderer: PdfRendererService,
    private readonly storage: StorageService,
  ) {
    super();
  }

  async process(job: Job<{ documentId: string }>) {
    const document = await this.prisma.document.findUnique({ where: { id: job.data.documentId } });
    if (!document) throw new Error('Document record not found.');
    await this.prisma.document.update({ where: { id: document.id }, data: { status: DocumentStatus.PROCESSING } });
    try {
      const pdf = await this.renderer.render(document.entityType, document.entityId);
      const stored = await this.storage.put(`documents/${document.fileName}`, pdf, 'application/pdf');
      await this.prisma.document.update({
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
      return { documentId: document.id, storageKey: stored.key };
    } catch (error) {
      await this.prisma.document.update({
        where: { id: document.id },
        data: { status: DocumentStatus.FAILED, errorMessage: error instanceof Error ? error.message : String(error) },
      });
      throw error;
    }
  }
}
