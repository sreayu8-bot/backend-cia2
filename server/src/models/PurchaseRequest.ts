import mongoose, { Document, Schema } from 'mongoose';
import { REQUEST_STATUS, REQUEST_PRIORITY, RequestStatus, RequestPriority } from '../config/constants';

export interface IPurchaseRequest extends Document {
  prNumber: string;
  title: string;
  itemName: string;
  itemDescription: string;
  category: mongoose.Types.ObjectId | string;
  categoryName?: string;
  quantity: number;
  unitPrice: number;
  totalCost: number;
  department: mongoose.Types.ObjectId | string;
  departmentName?: string;
  priority: RequestPriority;
  businessJustification: string;
  preferredVendor: string;
  requiredDeliveryDate: Date;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: number;
  requester: mongoose.Types.ObjectId | string;
  status: RequestStatus;
  currentStep: number;
  totalSteps: number;
  currentApproverRole: string;
  workflowId?: mongoose.Types.ObjectId | string;
  rejectionReason?: string;
  infoRequestedMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PurchaseRequestSchema = new Schema<IPurchaseRequest>(
  {
    prNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Request title is required'],
      trim: true,
      maxlength: 200,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: 200,
    },
    itemDescription: {
      type: String,
      required: [true, 'Item description is required'],
      trim: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    categoryName: {
      type: String,
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0.01, 'Unit price must be greater than zero'],
    },
    totalCost: {
      type: Number,
      required: true,
      min: 0.01,
    },
    department: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    departmentName: {
      type: String,
      default: '',
    },
    priority: {
      type: String,
      enum: Object.values(REQUEST_PRIORITY),
      default: REQUEST_PRIORITY.MEDIUM,
      index: true,
    },
    businessJustification: {
      type: String,
      required: [true, 'Business justification is required'],
      trim: true,
    },
    preferredVendor: {
      type: String,
      required: [true, 'Preferred vendor is required'],
      trim: true,
    },
    requiredDeliveryDate: {
      type: Date,
      required: [true, 'Required delivery date is required'],
    },
    attachmentUrl: {
      type: String,
      default: '',
    },
    attachmentName: {
      type: String,
      default: '',
    },
    attachmentSize: {
      type: Number,
      default: 0,
    },
    requester: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUS),
      default: REQUEST_STATUS.PENDING,
      index: true,
    },
    currentStep: {
      type: Number,
      default: 1,
    },
    totalSteps: {
      type: Number,
      default: 1,
    },
    currentApproverRole: {
      type: String,
      default: 'manager',
    },
    workflowId: {
      type: Schema.Types.ObjectId,
      ref: 'ApprovalWorkflow',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    infoRequestedMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Auto calculate total cost before save
PurchaseRequestSchema.pre('validate', function (next) {
  if (this.quantity && this.unitPrice) {
    this.totalCost = Number((this.quantity * this.unitPrice).toFixed(2));
  }
  next();
});

export const PurchaseRequest = mongoose.model<IPurchaseRequest>('PurchaseRequest', PurchaseRequestSchema);

