import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageDriver } from '@prisma/client';
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { createHash } from 'crypto';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { dirname, resolve } from 'path';
import { Readable } from 'stream';

export type StoredObject = {
  key: string;
  driver: 'LOCAL' | 'S3' | 'SUPABASE';
  checksum: string;
};

type RuntimeStorageDriver = 'local' | 's3' | 'supabase';

@Injectable()
export class StorageService {
  private readonly driver: RuntimeStorageDriver;
  private readonly localPath: string;
  private readonly bucket: string;
  private readonly s3: S3Client;
  private readonly supabaseUrl?: string;
  private readonly supabaseServiceRoleKey?: string;
  private bucketReady = false;

  constructor(private readonly config: ConfigService) {
    this.driver = config.get<RuntimeStorageDriver>('STORAGE_DRIVER', 'local');
    this.localPath = resolve(
      config.get<string>('LOCAL_STORAGE_PATH', './storage'),
    );
    this.bucket =
      this.driver === 'supabase'
        ? config.get<string>(
            'SUPABASE_STORAGE_BUCKET',
            'security-erp-documents',
          )
        : config.get<string>('S3_BUCKET', 'security-erp');

    this.supabaseUrl = config.get<string>('SUPABASE_URL')?.replace(/\/$/, '');
    this.supabaseServiceRoleKey = config.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    this.s3 = new S3Client({
      endpoint: config.get<string>('S3_ENDPOINT'),
      region: config.get<string>('S3_REGION', 'us-east-1'),
      forcePathStyle:
        config.get<string>('S3_FORCE_PATH_STYLE', 'true') === 'true',
      credentials: {
        accessKeyId: config.get<string>('S3_ACCESS_KEY', ''),
        secretAccessKey: config.get<string>('S3_SECRET_KEY', ''),
      },
    });
  }

  async put(
    key: string,
    data: Buffer,
    contentType: string,
  ): Promise<StoredObject> {
    const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
    const checksum = createHash('sha256').update(data).digest('hex');

    if (this.driver === 'supabase') {
      const response = await fetch(this.supabaseObjectUrl(normalized), {
        method: 'POST',
        headers: {
          ...this.supabaseHeaders(),
          'Content-Type': contentType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(data),
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          `Supabase Storage upload failed (${response.status}): ${message}`,
        );
      }
      return { key: normalized, driver: 'SUPABASE', checksum };
    }

    if (this.driver === 's3') {
      await this.ensureBucket();
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: normalized,
          Body: data,
          ContentType: contentType,
        }),
      );
      return { key: normalized, driver: 'S3', checksum };
    }

    const fullPath = this.resolveLocalPath(normalized);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, data);
    return { key: normalized, driver: 'LOCAL', checksum };
  }

  async get(key: string, storedDriver?: StorageDriver): Promise<Buffer> {
    const effectiveDriver = storedDriver
      ? storedDriver === StorageDriver.SUPABASE
        ? 'supabase'
        : storedDriver === StorageDriver.S3
          ? 's3'
          : 'local'
      : this.driver;

    if (effectiveDriver === 'supabase') {
      const response = await fetch(this.supabaseObjectUrl(key), {
        method: 'GET',
        headers: this.supabaseHeaders(),
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          `Supabase Storage download failed (${response.status}): ${message}`,
        );
      }
      return Buffer.from(await response.arrayBuffer());
    }

    if (effectiveDriver === 's3') {
      const result = await this.s3.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return this.streamToBuffer(result.Body as Readable);
    }

    return readFile(this.resolveLocalPath(key));
  }

  private supabaseHeaders(): Record<string, string> {
    if (!this.supabaseServiceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured.');
    }
    return {
      apikey: this.supabaseServiceRoleKey,
      Authorization: `Bearer ${this.supabaseServiceRoleKey}`,
    };
  }

  private supabaseObjectUrl(key: string): string {
    if (!this.supabaseUrl) {
      throw new Error('SUPABASE_URL is not configured.');
    }
    const encodedBucket = encodeURIComponent(this.bucket);
    const encodedKey = key
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    return `${this.supabaseUrl}/storage/v1/object/${encodedBucket}/${encodedKey}`;
  }

  private resolveLocalPath(key: string): string {
    const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
    const fullPath = resolve(this.localPath, normalized);
    const rootWithSeparator = `${this.localPath}${
      process.platform === 'win32' ? '\\' : '/'
    }`;
    if (
      fullPath !== this.localPath &&
      !fullPath.startsWith(rootWithSeparator)
    ) {
      throw new Error('Invalid storage path.');
    }
    return fullPath;
  }

  private async ensureBucket(): Promise<void> {
    if (this.bucketReady) return;
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
    this.bucketReady = true;
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
}
