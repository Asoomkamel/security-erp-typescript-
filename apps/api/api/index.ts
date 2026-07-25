import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { type Express, type Request, type Response } from 'express';
import { AppModule } from '../src/app.module';
import { configureApplication } from '../src/bootstrap';

let cachedServer: Promise<Express> | undefined;

async function createServer(): Promise<Express> {
  const expressServer = express();
  const app = await NestFactory.create(
    AppModule,
    new ExpressAdapter(expressServer),
    { bufferLogs: true },
  );

  await configureApplication(app, {
    enableSwagger: process.env.ENABLE_SWAGGER === 'true',
  });
  await app.init();
  return expressServer;
}

function getServer(): Promise<Express> {
  cachedServer ??= createServer();
  return cachedServer;
}

export default async function handler(
  request: Request,
  response: Response,
) {
  try {
    const server = await getServer();
    return server(request, response);
  } catch (error) {
    console.error('Security ERP serverless bootstrap failed:', error);
    if (!response.headersSent) {
      return response.status(500).json({
        statusCode: 500,
        message: 'The API failed to start. Check Vercel Runtime Logs and environment variables.',
      });
    }
    return response.end();
  }
}
