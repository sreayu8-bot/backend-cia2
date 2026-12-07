export type UserRole = 'employee' | 'manager' | 'admin';

export type RequestStatus =
  | 'draft'
  | 'pending'
  | 'in_review'
  | 'approved'
  | 'rejected'
  | 'info_requested'
  | 'cancelled';

export type RequestPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Department {
  _id: string;
  name: string;
  code: string;
  description?: string;
  manager?: {
    _id: string;
    name: string;
    email: string;
  } | string;
  budget: number;
  spent: number;
  isActive: boolean;
}

export interface Category {
  _id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  department?: Department | string;
  manager?: {
    _id: string;
    name: string;
    email: string;
  } | string;
  isActive: boolean;
  jobTitle?: string;
  phone?: string;
  avatar?: string;
  createdAt?: string;
}

export interface ApprovalStep {
  stepNumber: number;
  role: string;
  label: string;
}

export interface ApprovalWorkflow {
  _id: string;
  name: string;
  description?: string;
  minAmount: number;
  maxAmount: number | null;
  steps: ApprovalStep[];
  isActive: boolean;
}

export interface ApprovalAction {
  _id: string;
  purchaseRequest: string;
  approver: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  approverName: string;
  approverEmail: string;
  roleAtApproval: string;
  action: 'approved' | 'rejected' | 'info_requested' | 'resubmitted' | 'cancelled' | 'submitted';
  stepNumber: number;
  comments: string;
  createdAt: string;
}

export interface AuditLog {
  _id: string;
  actionType: string;
  user: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  actorSnapshot: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  request?: {
    _id: string;
    prNumber: string;
    title: string;
    totalCost: number;
  };
  prNumber?: string;
  previousValue?: any;
  newValue?: any;
  comments?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface PurchaseRequest {
  _id: string;
  prNumber: string;
  title: string;
  itemName: string;
  itemDescription: string;
  category: Category | string;
  categoryName?: string;
  quantity: number;
  unitPrice: number;
  totalCost: number;
  department: Department | string;
  departmentName?: string;
  priority: RequestPriority;
  businessJustification: string;
  preferredVendor: string;
  requiredDeliveryDate: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: number;
  requester: User;
  status: RequestStatus;
  currentStep: number;
  totalSteps: number;
  currentApproverRole: string;
  workflowId?: ApprovalWorkflow | string;
  rejectionReason?: string;
  infoRequestedMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  _id: string;
  recipient: string;
  sender?: {
    _id: string;
    name: string;
    email: string;
  };
  type: string;
  title: string;
  message: string;
  purchaseRequest?: string;
  prNumber?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  totalApprovedSpending: number;
  totalRequestedSpending: number;
  approvalRate: number;
  avgRequestCost: number;
}

export interface AnalyticsData {
  summary: AnalyticsSummary;
  monthlySpending: Array<{
    month: string;
    total: number;
    approved: number;
    count: number;
    approvedCount: number;
    rejectedCount: number;
  }>;
  departmentStats: Array<{
    departmentName: string;
    count: number;
    totalSpending: number;
    approvedSpending: number;
  }>;
  categoryStats: Array<{
    categoryName: string;
    count: number;
    totalSpending: number;
    approvedSpending: number;
  }>;
  statusDistribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  recentRequests: PurchaseRequest[];
}

