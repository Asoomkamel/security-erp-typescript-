import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { PdfRendererService } from './pdf-renderer.service';
import { PdfProcessor } from './pdf.processor';

const queueEnabled =
  process.env.VERCEL !== '1' && process.env.QUEUE_ENABLED !== 'false';

@Module({
  imports: queueEnabled ? [BullModule.registerQueue({ name: 'pdf' })] : [],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    PdfRendererService,
    ...(queueEnabled ? [PdfProcessor] : []),
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
