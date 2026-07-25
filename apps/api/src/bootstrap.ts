import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';

export type ConfigureApplicationOptions = {
  enableSwagger?: boolean;
};

export async function configureApplication(
  app: INestApplication,
  options: ConfigureApplicationOptions = {},
): Promise<void> {
  const config = app.get(ConfigService);
  const webOrigins = config
    .get<string>('WEB_ORIGIN', 'http://localhost:5173')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  const expressInstance = app.getHttpAdapter().getInstance();
  if (typeof expressInstance?.set === 'function') {
    expressInstance.set('trust proxy', 1);
  }

  app.setGlobalPrefix('api/v1');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cookieParser());

  app.use((request: Request, response: Response, next: NextFunction) => {
    const method = request.method.toUpperCase();
    const safeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(method);
    const authBootstrap =
      request.path.endsWith('/auth/login') ||
      request.path.endsWith('/auth/refresh');
    const bearerRequest = request.get('authorization')?.startsWith('Bearer ');

    if (safeMethod || authBootstrap || bearerRequest) return next();

    const cookieToken = request.cookies?.csrf_token as string | undefined;
    const headerToken = request.get('x-csrf-token');
    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      return response.status(403).json({
        statusCode: 403,
        message: 'Invalid CSRF token.',
      });
    }
    return next();
  });

  app.enableCors({
    origin(origin, callback) {
      if (!origin || webOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin is not allowed by CORS: ${origin}`), false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  if (options.enableSwagger !== false) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Security ERP API')
      .setDescription('Security Guard Company Management System API')
      .setVersion('1.6.0')
      .addCookieAuth('access_token')
      .addBearerAuth()
      .build();
    const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, swaggerDocument, {
      swaggerOptions: { persistAuthorization: true },
    });
  }
}
