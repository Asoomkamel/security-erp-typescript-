import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

const read = (relativePath) =>
  fs.readFileSync(path.join(root, relativePath), 'utf8');
const requireFile = (relativePath) => {
  if (!fs.existsSync(path.join(root, relativePath))) {
    errors.push(`Missing required file: ${relativePath}`);
  }
};

for (const file of [
  'vercel.json',
  'apps/api/vercel.json',
  'apps/api/api/index.ts',
  'apps/api/.env.example',
  'apps/web/.env.example',
  'PREPARE_SUPABASE_DATABASE.ps1',
  'SUPABASE_VERCEL_DEPLOYMENT_AR.md',
]) {
  requireFile(file);
}

const schema = read('apps/api/prisma/schema.prisma');
if (!schema.includes('directUrl = env("DIRECT_URL")')) {
  errors.push('Prisma DIRECT_URL is missing.');
}
if (!/enum StorageDriver\s*\{[^}]*SUPABASE/s.test(schema)) {
  errors.push('Prisma StorageDriver.SUPABASE is missing.');
}

const envSchema = read('apps/api/src/config/env.schema.ts');
for (const key of [
  'DATABASE_URL',
  'DIRECT_URL',
  'COOKIE_SAME_SITE',
  'QUEUE_ENABLED',
  'SUPABASE_SERVICE_ROLE_KEY',
]) {
  if (!envSchema.includes(key)) errors.push(`Environment key missing: ${key}`);
}

const handler = read('apps/api/api/index.ts');
if (!handler.includes('cachedServer') || !handler.includes('app.init()')) {
  errors.push('The cached NestJS Vercel handler is incomplete.');
}

const authController = read('apps/api/src/auth/auth.controller.ts');
if (!authController.includes('csrfToken') || !authController.includes('COOKIE_SAME_SITE')) {
  errors.push('Cross-origin CSRF/cookie support is incomplete.');
}

const client = read('apps/web/src/api/client.ts');
if (!client.includes('csrfToken') || !client.includes('withCredentials: true')) {
  errors.push('Frontend credential/CSRF support is incomplete.');
}

const appModule = read('apps/api/src/app.module.ts');
if (!appModule.includes("process.env.VERCEL !== '1'")) {
  errors.push('Serverless queue disabling rule is missing.');
}

const storage = read('apps/api/src/storage/storage.service.ts');
if (!storage.includes('/storage/v1/object/') || !storage.includes("driver: 'SUPABASE'")) {
  errors.push('Supabase Storage adapter is incomplete.');
}

for (const jsonFile of ['vercel.json', 'apps/api/vercel.json']) {
  try {
    JSON.parse(read(jsonFile));
  } catch (error) {
    errors.push(`${jsonFile} is invalid JSON: ${error.message}`);
  }
}

if (errors.length) {
  console.error(`Supabase/Vercel validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

console.log('[OK] Prisma uses pooled runtime and direct schema URLs.');
console.log('[OK] NestJS has a cached Vercel serverless handler.');
console.log('[OK] Cross-origin cookies and CSRF token transport are configured.');
console.log('[OK] BullMQ is disabled automatically on Vercel.');
console.log('[OK] Supabase Storage is available for persistent documents.');
console.log('[OK] Frontend and API Vercel configurations are present.');
