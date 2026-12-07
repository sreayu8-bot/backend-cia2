import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId | string;
  sender?: mongoose.Types.ObjectId | string;
  type:
    | 'REQUEST_SUBMITTED'
    | 'APPROVAL_REQUIRED'
    | 'REQUEST_APPROVED'
    | 'REQUEST_REJECTED'
    | 'INFO_REQUESTED'
    | 'REQUEST_RESUBMITTED'
    | 'REQUEST_CANCELLED'
    | 'SYSTEM';
  title: string;
  message: string;
  purchaseRequest?: mongoose.Types.ObjectId | string;
  prNumber?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: [
        'REQUEST_SUBMITTED',
        'APPROVAL_REQUIRED',
        'REQUEST_APPROVED',
        'REQUEST_REJECTED',
        'INFO_REQUESTED',
        'REQUEST_RESUBMITTED',
        'REQUEST_CANCELLED',
        'SYSTEM',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    purchaseRequest: {
      type: Schema.Types.ObjectId,
      ref: 'PurchaseRequest',
      default: null,
      index: true,
    },
    prNumber: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);

