import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('System')
@Controller()
export class RootController {
  @Get()
  @ApiOperation({ summary: 'Get Security ERP API information' })
  getApiInformation() {
    return {
      status: 'ok',
      service: 'security-erp-api',
      version: '1.6.0',
      runtime: process.env.VERCEL === '1' ? 'vercel-serverless' : 'node',
      message: 'Security ERP API is running.',
      health: '/api/v1/health',
      liveness: '/api/v1/health/live',
      documentation: process.env.ENABLE_SWAGGER === 'true' ? '/docs' : null,
    };
  }
}
