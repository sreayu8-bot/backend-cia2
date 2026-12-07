import mongoose, { Document, Schema } from 'mongoose';

export interface IApprovalAction extends Document {
  purchaseRequest: mongoose.Types.ObjectId | string;
  approver: mongoose.Types.ObjectId | string;
  approverName: string;
  approverEmail: string;
  roleAtApproval: string;
  action: 'approved' | 'rejected' | 'info_requested' | 'resubmitted' | 'cancelled' | 'submitted';
  stepNumber: number;
  comments: string;
  createdAt: Date;
}

const ApprovalActionSchema = new Schema<IApprovalAction>(
  {
    purchaseRequest: {
      type: Schema.Types.ObjectId,
      ref: 'PurchaseRequest',
      required: true,
      index: true,
    },
    approver: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    approverName: {
      type: String,
      required: true,
    },
    approverEmail: {
      type: String,
      required: true,
    },
    roleAtApproval: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      enum: ['approved', 'rejected', 'info_requested', 'resubmitted', 'cancelled', 'submitted'],
      required: true,
    },
    stepNumber: {
      type: Number,
      default: 1,
    },
    comments: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable record
  }
);

export const ApprovalAction = mongoose.model<IApprovalAction>('ApprovalAction', ApprovalActionSchema);

