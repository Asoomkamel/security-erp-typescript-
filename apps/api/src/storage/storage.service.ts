import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import { StorageDriver } from '@prisma/client';

export interface StoredFile {
  key: string;
  driver: StorageDriver;
  checksum: string;
}

@Injectable()
export class StorageService {
  private readonly driver: StorageDriver;
  private readonly localPath: string;
  private readonly bucket: string;
  private readonly s3Client: S3Client | null;

  constructor(private readonly config: ConfigService) {
    this.driver =
      this.config.get<string>('STORAGE_DRIVER', 'local') === 's3'
        ? StorageDriver.S3
        : StorageDriver.LOCAL;
    this.localPath = this.config.get<string>('LOCAL_STORAGE_PATH', './storage');
    this.bucket = this.config.get<string>('S3_BUCKET', 'security-erp');

    if (this.driver === StorageDriver.S3) {
      const accessKeyId = this.config.get<string>('S3_ACCESS_KEY');
      const secretAccessKey = this.config.get<string>('S3_SECRET_KEY');
      this.s3Client = new S3Client({
        region: this.config.get<string>('S3_REGION', 'us-east-1'),
        endpoint: this.config.get<string>('S3_ENDPOINT'),
        forcePathStyle:
          this.config.get<string>('S3_FORCE_PATH_STYLE', 'true') === 'true',
        credentials:
          accessKeyId && secretAccessKey
            ? { accessKeyId, secretAccessKey }
            : undefined,
      });
    } else {
      this.s3Client = null;
    }
  }

  async put(key: string, buffer: Buffer, contentType: string): Promise<StoredFile> {
    const checksum = createHash('sha256').update(buffer).digest('hex');

    if (this.driver === StorageDriver.S3 && this.s3Client) {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: contentType,
        }),
      );
    } else {
      const fullPath = path.join(this.localPath, key);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, buffer);
    }

    return { key, driver: this.driver, checksum };
  }

  async get(key: string, driver: StorageDriver = this.driver): Promise<Buffer> {
    if (driver === StorageDriver.S3 && this.s3Client) {
      const result = await this.s3Client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      const bytes = await result.Body?.transformToByteArray();
      return Buffer.from(bytes ?? []);
    }

    const fullPath = path.join(this.localPath, key);
    return fs.readFile(fullPath);
  }
}
