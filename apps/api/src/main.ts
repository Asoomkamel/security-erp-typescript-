import 'reflect-metadata';
<<<<<<< HEAD
import { RequestMethod, ValidationPipe } from '@nestjs/common';
=======
>>>>>>> 5436836 (Describe the new changes)
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { configureApplication } from './bootstrap';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  await configureApplication(app, { enableSwagger: true });

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);
<<<<<<< HEAD
  const webOrigin = config.get<string>('WEB_ORIGIN', 'http://localhost:5173');

  app.setGlobalPrefix('api/v1', { exclude: [{ path: '/', method: RequestMethod.GET }] });
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cookieParser());
  app.use((request: Request, response: Response, next: NextFunction) => {
    const method = request.method.toUpperCase();
    const safeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(method);
    const authBootstrap = request.path.endsWith('/auth/login') || request.path.endsWith('/auth/refresh');
    const bearerRequest = request.get('authorization')?.startsWith('Bearer ');
    if (safeMethod || authBootstrap || bearerRequest) return next();

    const cookieToken = request.cookies?.csrf_token as string | undefined;
    const headerToken = request.get('x-csrf-token');
    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      return response.status(403).json({ statusCode: 403, message: 'Invalid CSRF token.' });
    }
    return next();
  });
  app.enableCors({
    origin: webOrigin.split(',').map((value) => value.trim()),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Security ERP API')
    .setDescription('Security Guard Company Management System API')
    .setVersion('1.5.0')
    .addCookieAuth('access_token')
    .addBearerAuth()
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument, {
    swaggerOptions: { persistAuthorization: true },
  });

=======
>>>>>>> 5436836 (Describe the new changes)
  await app.listen(port);

  console.log(`Security ERP API running at http://localhost:${port}/api/v1`);
  console.log(`Swagger documentation at http://localhost:${port}/docs`);
}

void bootstrap();
