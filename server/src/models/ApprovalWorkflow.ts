import mongoose, { Document, Schema } from 'mongoose';

export interface IApprovalStep {
  stepNumber: number;
  role: string; // 'manager' | 'admin' | specific role
  label: string;
}

export interface IApprovalWorkflow extends Document {
  name: string;
  description?: string;
  minAmount: number;
  maxAmount: number | null; // null represents no upper limit
  steps: IApprovalStep[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ApprovalStepSchema = new Schema<IApprovalStep>(
  {
    stepNumber: {
      type: Number,
      required: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const ApprovalWorkflowSchema = new Schema<IApprovalWorkflow>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    minAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    maxAmount: {
      type: Number,
      default: null, // null = unbounded
    },
    steps: {
      type: [ApprovalStepSchema],
      required: true,
      validate: [(val: IApprovalStep[]) => val.length > 0, 'Workflow must have at least one step'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const ApprovalWorkflow = mongoose.model<IApprovalWorkflow>('ApprovalWorkflow', ApprovalWorkflowSchema);

