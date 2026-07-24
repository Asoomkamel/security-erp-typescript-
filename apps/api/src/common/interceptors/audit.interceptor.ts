import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { tap } from 'rxjs';
import { AuditService } from '../../audit/audit.service';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): ReturnType<CallHandler['handle']> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const method = request.method.toUpperCase();
    const path = request.path ?? request.url;
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) || path.includes('/auth/')) {
      return next.handle();
    }

    return next.handle().pipe(
      tap((response: any) => {
        const segments = path.split('/').filter(Boolean);
        const entityType = segments[0] ?? 'unknown';
        const entityId = response?.id ?? request.params?.id ?? request.params?.clientId ?? null;
        void this.audit.record({
          branchId: request.user?.branchId ?? null,
          userId: request.user?.id ?? null,
          action: method,
          entityType,
          entityId,
          newValues: this.sanitize(request.body) as any,
          ipAddress: request.ip,
          userAgent: request.get('user-agent') ?? undefined,
        }).catch(() => undefined);
      }),
    );
  }

  private sanitize(value: unknown): unknown {
    if (Array.isArray(value)) return value.map((item) => this.sanitize(item));
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        /password|token|secret|authorization/i.test(key) ? '[REDACTED]' : this.sanitize(item),
      ]),
    );
  }
}
