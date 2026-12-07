import { Notification, INotification } from '../models/Notification';
import { User } from '../models/User';
import mongoose from 'mongoose';

interface CreateNotificationParams {
  recipientId: string | mongoose.Types.ObjectId;
  senderId?: string | mongoose.Types.ObjectId;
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
  requestId?: string | mongoose.Types.ObjectId;
  prNumber?: string;
}

export const createNotification = async (params: CreateNotificationParams): Promise<INotification> => {
  try {
    const notification = new Notification({
      recipient: params.recipientId,
      sender: params.senderId || null,
      type: params.type,
      title: params.title,
      message: params.message,
      purchaseRequest: params.requestId || null,
      prNumber: params.prNumber || '',
    });

    return await notification.save();
  } catch (error) {
    console.error('[Notification Service Error] Failed to create notification:', error);
    throw error;
  }
};

// Notify users with specific role (e.g. notify all managers in department or all admins)
export const notifyRole = async (
  role: string,
  departmentId: any,
  data: Omit<CreateNotificationParams, 'recipientId'>
): Promise<void> => {
  try {
    const query: any = { role, isActive: true };
    if (role === 'manager' && departmentId) {
      query.department = departmentId;
    }

    const users = await User.find(query);
    const notifications = users.map((user) => ({
      recipient: user._id,
      sender: data.senderId || null,
      type: data.type,
      title: data.title,
      message: data.message,
      purchaseRequest: data.requestId || null,
      prNumber: data.prNumber || '',
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (error) {
    console.error('[Notification Service Error] Failed to broadcast notification to role:', error);
  }
};

