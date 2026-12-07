import mongoose, { Document, Schema } from 'mongoose';
import { AUDIT_ACTIONS, AuditAction } from '../config/constants';

export interface IActorSnapshot {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface IAuditLog extends Document {
  actionType: AuditAction;
  user: mongoose.Types.ObjectId | string;
  actorSnapshot: IActorSnapshot;
  request?: mongoose.Types.ObjectId | string;
  prNumber?: string;
  previousValue?: any;
  newValue?: any;
  comments?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const ActorSnapshotSchema = new Schema<IActorSnapshot>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    role: { type: String, required: true },
  },
  { _id: false }
);

const AuditLogSchema = new Schema<IAuditLog>(
  {
    actionType: {
      type: String,
      enum: Object.values(AUDIT_ACTIONS),
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    actorSnapshot: {
      type: ActorSnapshotSchema,
      required: true,
    },
    request: {
      type: Schema.Types.ObjectId,
      ref: 'PurchaseRequest',
      index: true,
      default: null,
    },
    prNumber: {
      type: String,
      index: true,
      default: '',
    },
    previousValue: {
      type: Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: Schema.Types.Mixed,
      default: null,
    },
    comments: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable append-only audit trail
  }
);

// Optimize sorting by creation date
AuditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);

