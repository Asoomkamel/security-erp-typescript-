import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    // Vercel reuses warm function instances. Disconnecting the Prisma client
    // after every invocation causes unnecessary reconnects and pool pressure.
    if (process.env.VERCEL !== '1') {
      await this.$disconnect();
    }
  }
}
