import { z } from 'zod';

const OptionalUrl = z.preprocess(
  (value) => (value === '' || value === undefined ? undefined : value),
  z.string().url().optional(),
);

const OptionalString = z.preprocess(
  (value) => (value === '' || value === undefined ? undefined : value),
  z.string().optional(),
);

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    WEB_ORIGIN: z.string().default('http://localhost:5173'),

    // Prisma runtime URL should use the Supabase transaction pooler on Vercel.
    DATABASE_URL: z.string().min(1),
    // Prisma schema changes should use the Supabase direct/session connection.
    DIRECT_URL: z.string().min(1),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_TTL: z.string().default('15m'),
    JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(7),

    COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    COOKIE_DOMAIN: OptionalString,

    // BullMQ is intentionally optional for serverless deployments.
    QUEUE_ENABLED: z.enum(['true', 'false']).default('false'),
    REDIS_HOST: z.string().default('127.0.0.1'),
    REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
    REDIS_PASSWORD: OptionalString,
    REDIS_TLS: z.enum(['true', 'false']).default('false'),

    STORAGE_DRIVER: z.enum(['local', 's3', 'supabase']).default('local'),
    LOCAL_STORAGE_PATH: z.string().default('./storage'),

    S3_ENDPOINT: OptionalUrl,
    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().default('security-erp'),
    S3_ACCESS_KEY: OptionalString,
    S3_SECRET_KEY: OptionalString,
    S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).default('true'),

    SUPABASE_URL: OptionalUrl,
    SUPABASE_SERVICE_ROLE_KEY: OptionalString,
    SUPABASE_STORAGE_BUCKET: z.string().default('security-erp-documents'),

    PDF_BROWSER_HEADLESS: z.enum(['true', 'false']).default('true'),
    PDF_BROWSER_EXECUTABLE_PATH: OptionalString,

    VERCEL: OptionalString,
    VERCEL_ENV: OptionalString,
  })
  .superRefine((value, context) => {
    if (value.COOKIE_SAME_SITE === 'none' && value.COOKIE_SECURE !== 'true') {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none.',
      });
    }

    if (value.STORAGE_DRIVER === 'supabase') {
      if (!value.SUPABASE_URL) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SUPABASE_URL'],
          message: 'Required when STORAGE_DRIVER is supabase.',
        });
      }
      if (!value.SUPABASE_SERVICE_ROLE_KEY) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SUPABASE_SERVICE_ROLE_KEY'],
          message: 'Required when STORAGE_DRIVER is supabase.',
        });
      }
    }

    if (value.STORAGE_DRIVER === 's3') {
      if (!value.S3_ACCESS_KEY || !value.S3_SECRET_KEY) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['S3_ACCESS_KEY'],
          message: 'S3 credentials are required when STORAGE_DRIVER is s3.',
        });
      }
    }
  });

export type EnvironmentVariables = z.infer<typeof EnvSchema>;

export function validateEnvironment(input: Record<string, unknown>) {
  const parsed = EnvSchema.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}
