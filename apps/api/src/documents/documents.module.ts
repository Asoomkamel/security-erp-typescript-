import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { PdfRendererService } from './pdf-renderer.service';
import { PdfProcessor } from './pdf.processor';
import { StorageModule } from '../storage/storage.module';

const queueEnabled =
  process.env.VERCEL !== '1' && process.env.QUEUE_ENABLED !== 'false';

@Module({
<<<<<<< HEAD
  imports: [BullModule.registerQueue({ name: 'pdf' }), StorageModule],
=======
  imports: queueEnabled ? [BullModule.registerQueue({ name: 'pdf' })] : [],
>>>>>>> 5436836 (Describe the new changes)
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    PdfRendererService,
    ...(queueEnabled ? [PdfProcessor] : []),
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
