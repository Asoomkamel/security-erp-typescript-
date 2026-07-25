import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('live')
  liveness() {
    return {
      status: 'ok',
      service: 'security-erp-api',
      runtime: process.env.VERCEL === '1' ? 'vercel-serverless' : 'node',
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  async status() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        database: 'connected',
        service: 'security-erp-api',
        runtime: process.env.VERCEL === '1' ? 'vercel-serverless' : 'node',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'unavailable',
        service: 'security-erp-api',
        message: 'The API is running, but the PostgreSQL connection failed.',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
