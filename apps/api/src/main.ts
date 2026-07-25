import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { configureApplication } from './bootstrap';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  await configureApplication(app, { enableSwagger: true });

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);
  await app.listen(port);

  console.log(`Security ERP API running at http://localhost:${port}/api/v1`);
  console.log(`Swagger documentation at http://localhost:${port}/docs`);
}

void bootstrap();
