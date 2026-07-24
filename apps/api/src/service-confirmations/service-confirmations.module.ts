import { Module } from '@nestjs/common';
import { ServiceConfirmationsController } from './service-confirmations.controller';
import { ServiceConfirmationsService } from './service-confirmations.service';

@Module({ controllers: [ServiceConfirmationsController], providers: [ServiceConfirmationsService], exports: [ServiceConfirmationsService] })
export class ServiceConfirmationsModule {}
