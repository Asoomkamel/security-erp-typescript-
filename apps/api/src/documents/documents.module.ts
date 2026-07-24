import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { PdfRendererService } from './pdf-renderer.service';
import { PdfProcessor } from './pdf.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'pdf' })],
  controllers: [DocumentsController],
  providers: [DocumentsService, PdfRendererService, PdfProcessor],
  exports: [DocumentsService],
})
export class DocumentsModule {}
