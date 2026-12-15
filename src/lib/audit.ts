import { prisma } from './prisma';

export interface AuditContext {
  userId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function recordAudit(params: {
  entityType: 'TRANSACTION' | 'CERTIFICATE' | 'DEVICE' | 'EVIDENCE' | 'USER';
  entityId: string;
  action: string;
  metadata?: Record<string, unknown>;
  context?: AuditContext;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      userId: params.context?.userId ?? null,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      metadata: JSON.stringify(params.metadata ?? {}),
      ipAddress: params.context?.ipAddress ?? null,
      userAgent: params.context?.userAgent?.slice(0, 255) ?? null,
    },
  });
}

export function extractRequestContext(request: Request, userId?: string | null): AuditContext {
  const forwarded = request.headers.get('x-forwarded-for');
  const ipAddress = forwarded ? forwarded.split(',')[0]?.trim() ?? null : null;
  const userAgent = request.headers.get('user-agent');
  return { userId: userId ?? null, ipAddress, userAgent };
}
