import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { RootController } from './root.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ClientsModule } from './clients/clients.module';
import { WorkersModule } from './workers/workers.module';
import { QuotationsModule } from './quotations/quotations.module';
import { ContractsModule } from './contracts/contracts.module';
import { SchedulesModule } from './schedules/schedules.module';
import { IncidentsModule } from './incidents/incidents.module';
import { AttendanceModule } from './attendance/attendance.module';
import { StorageModule } from './storage/storage.module';
import { DocumentsModule } from './documents/documents.module';
import { SettingsModule } from './settings/settings.module';
import { AuditModule } from './audit/audit.module';
import { SitesModule } from './sites/sites.module';
import { ProvidersModule } from './providers/providers.module';
import { ServiceConfirmationsModule } from './service-confirmations/service-confirmations.module';
import { SettlementsModule } from './settlements/settlements.module';
import { InvoicesModule } from './invoices/invoices.module';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { SequencesModule } from './sequences/sequences.module';
import { BranchesModule } from './branches/branches.module';
import { UsersModule } from './users/users.module';
import { AmendmentsModule } from './amendments/amendments.module';
import { EvaluationsModule } from './evaluations/evaluations.module';
import { validateEnvironment } from './config/env.schema';

const queueEnabled =
  process.env.VERCEL !== '1' && process.env.QUEUE_ENABLED !== 'false';

const queueImports = queueEnabled
  ? [
      BullModule.forRootAsync({
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          connection: {
            host: config.get<string>('REDIS_HOST', '127.0.0.1'),
            port: Number(config.get<number>('REDIS_PORT', 6379)),
            password: config.get<string>('REDIS_PASSWORD') || undefined,
            tls:
              config.get<string>('REDIS_TLS', 'false') === 'true'
                ? {}
                : undefined,
          },
        }),
      }),
    ]
  : [];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    ...queueImports,
    PrismaModule,
    SequencesModule,
    AuthModule,
    BranchesModule,
    UsersModule,
    AmendmentsModule,
    EvaluationsModule,
    HealthModule,
    DashboardModule,
    ClientsModule,
    WorkersModule,
    QuotationsModule,
    ContractsModule,
    SchedulesModule,
    IncidentsModule,
    AttendanceModule,
    StorageModule,
    DocumentsModule,
    SettingsModule,
    AuditModule,
    SitesModule,
    ProvidersModule,
    ServiceConfirmationsModule,
    SettlementsModule,
    InvoicesModule,
  ],
  controllers: [RootController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: AuditInterceptor }],
})
export class AppModule {}
