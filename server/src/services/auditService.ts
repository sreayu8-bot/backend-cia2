import { AuditLog, IAuditLog } from '../models/AuditLog';
import { AuditAction } from '../config/constants';
import { Request } from 'express';

interface LogAuditParams {
  actionType: AuditAction;
  user: {
    _id?: any;
    id?: any;
    name: string;
    email: string;
    role: string;
  };
  request?: any;
  prNumber?: string;
  previousValue?: any;
  newValue?: any;
  comments?: string;
  req?: Request;
}

export const logAudit = async (params: LogAuditParams): Promise<IAuditLog> => {
  try {
    const userId = params.user._id || params.user.id;
    const actorSnapshot = {
      id: String(userId),
      name: params.user.name,
      email: params.user.email,
      role: params.user.role,
    };

    let ipAddress = '';
    let userAgent = '';
    if (params.req) {
      ipAddress =
        (params.req.headers['x-forwarded-for'] as string) ||
        params.req.socket.remoteAddress ||
        '';
      userAgent = params.req.headers['user-agent'] || '';
    }

    const auditEntry = new AuditLog({
      actionType: params.actionType,
      user: userId,
      actorSnapshot,
      request: params.request ? (params.request._id || params.request) : undefined,
      prNumber: params.prNumber || (params.request && params.request.prNumber) || '',
      previousValue: params.previousValue,
      newValue: params.newValue,
      comments: params.comments || '',
      ipAddress,
      userAgent,
    });

    return await auditEntry.save();
  } catch (error) {
    console.error('[Audit Service Error] Failed to log audit event:', error);
    throw error;
  }
};

