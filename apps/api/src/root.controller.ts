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
      version: '1.4.0',
      message: 'Security ERP API is running.',
      health: '/api/v1/health',
      documentation: '/docs',
      frontend: 'http://localhost:5173',
    };
  }
}
