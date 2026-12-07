import { Response } from 'express';
import { User } from '../models/User';
import { PurchaseRequest } from '../models/PurchaseRequest';
import { Department } from '../models/Department';
import { Category } from '../models/Category';
import { ApprovalWorkflow } from '../models/ApprovalWorkflow';
import { AuditLog } from '../models/AuditLog';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAudit } from '../services/auditService';
import { AUDIT_ACTIONS, REQUEST_STATUS, USER_ROLES } from '../config/constants';
import mongoose from 'mongoose';

// ==================== USER MANAGEMENT ====================

export const getUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, department, search, isActive } = req.query;
    const query: any = {};

    if (role && role !== 'all') query.role = role;
    if (department && department !== 'all') query.department = department;
    if (isActive !== undefined && isActive !== 'all') query.isActive = isActive === 'true';
    if (search) {
      const searchRegex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }, { jobTitle: searchRegex }];
    }

    const users = await User.find(query)
      .populate('department', 'name code')
      .populate('manager', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching users' });
  }
};

export const createUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password, role, department, manager, jobTitle, phone } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(409).json({ success: false, message: 'User with this email already exists' });
      return;
    }

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password,
      role: role || USER_ROLES.EMPLOYEE,
      department: department || null,
      manager: manager || null,
      jobTitle: jobTitle || '',
      phone: phone || '',
      isActive: true,
    });

    await newUser.save();
    const populated = await User.findById(newUser._id).populate('department manager');

    await logAudit({
      actionType: AUDIT_ACTIONS.USER_CREATED,
      user: req.user!,
      newValue: { id: newUser._id, email: newUser.email, role: newUser.role },
      comments: `Admin created user ${newUser.name} with role "${newUser.role}"`,
      req,
    });

    res.status(201).json({ success: true, message: 'User created successfully', user: populated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error creating user' });
  }
};

export const updateUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, department, manager, jobTitle, phone, isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const previousValue = {
      name: user.name,
      role: user.role,
      department: user.department,
      manager: user.manager,
      isActive: user.isActive,
    };

    if (name) user.name = name;
    if (role && role !== user.role) {
      await logAudit({
        actionType: AUDIT_ACTIONS.USER_ROLE_CHANGED,
        user: req.user!,
        previousValue: { role: user.role },
        newValue: { role },
        comments: `Admin updated role for user ${user.name} from ${user.role} to ${role}`,
        req,
      });
      user.role = role;
    }
    if (department !== undefined) user.department = department || null;
    if (manager !== undefined) user.manager = manager || null;
    if (jobTitle !== undefined) user.jobTitle = jobTitle;
    if (phone !== undefined) user.phone = phone;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();
    const updated = await User.findById(user._id).populate('department manager');

    await logAudit({
      actionType: AUDIT_ACTIONS.USER_STATUS_CHANGED,
      user: req.user!,
      previousValue,
      newValue: {
        name: user.name,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
      },
      comments: `Admin updated user record for ${user.name}`,
      req,
    });

    res.status(200).json({ success: true, message: 'User updated successfully', user: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating user' });
  }
};

export const toggleUserStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    // Prevent admin from deactivating themselves
    if (String(user._id) === String(req.user!._id)) {
      res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
      return;
    }

    const previousStatus = user.isActive;
    user.isActive = !user.isActive;
    await user.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.USER_STATUS_CHANGED,
      user: req.user!,
      previousValue: { isActive: previousStatus },
      newValue: { isActive: user.isActive },
      comments: `Admin ${user.isActive ? 'activated' : 'deactivated'} account for ${user.name}`,
      req,
    });

    res.status(200).json({
      success: true,
      message: `User account has been ${user.isActive ? 'activated' : 'deactivated'}`,
      isActive: user.isActive,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error changing user status' });
  }
};

// ==================== AUDIT LOGS ====================

export const getAuditLogs = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { actionType, userId, prNumber, startDate, endDate, page = 1, limit = 20 } = req.query;
    const query: any = {};

    if (actionType && actionType !== 'all') query.actionType = actionType;
    if (userId && userId !== 'all') query.user = userId;
    if (prNumber) query.prNumber = new RegExp(String(prNumber).trim(), 'i');

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit as string, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await AuditLog.countDocuments(query);
    const logs = await AuditLog.find(query)
      .populate('user', 'name email role')
      .populate('request', 'prNumber title totalCost')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const totalPages = Math.ceil(totalCount / limitNum);

    res.status(200).json({
      success: true,
      logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching audit logs' });
  }
};

// ==================== APPROVAL WORKFLOW RULES ====================

export const getWorkflows = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const workflows = await ApprovalWorkflow.find().sort({ minAmount: 1 });
    res.status(200).json({ success: true, workflows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching workflows' });
  }
};

export const createWorkflow = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, description, minAmount, maxAmount, steps, isActive } = req.body;

    const newWorkflow = new ApprovalWorkflow({
      name,
      description,
      minAmount: Number(minAmount),
      maxAmount: maxAmount !== null && maxAmount !== undefined && maxAmount !== '' ? Number(maxAmount) : null,
      steps,
      isActive: isActive !== undefined ? isActive : true,
    });

    await newWorkflow.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.WORKFLOW_CONFIG_MODIFIED,
      user: req.user!,
      newValue: newWorkflow,
      comments: `Admin created approval threshold rule: ${newWorkflow.name}`,
      req,
    });

    res.status(201).json({ success: true, message: 'Approval workflow rule created', workflow: newWorkflow });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error creating workflow rule' });
  }
};

export const updateWorkflow = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, minAmount, maxAmount, steps, isActive } = req.body;

    const workflow = await ApprovalWorkflow.findById(id);
    if (!workflow) {
      res.status(404).json({ success: false, message: 'Workflow rule not found' });
      return;
    }

    const previousValue = workflow.toObject();

    if (name) workflow.name = name;
    if (description !== undefined) workflow.description = description;
    if (minAmount !== undefined) workflow.minAmount = Number(minAmount);
    if (maxAmount !== undefined) {
      workflow.maxAmount = maxAmount !== null && maxAmount !== '' ? Number(maxAmount) : null;
    }
    if (steps) workflow.steps = steps;
    if (isActive !== undefined) workflow.isActive = isActive;

    await workflow.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.WORKFLOW_CONFIG_MODIFIED,
      user: req.user!,
      previousValue,
      newValue: workflow,
      comments: `Admin updated approval threshold rule: ${workflow.name}`,
      req,
    });

    res.status(200).json({ success: true, message: 'Workflow rule updated', workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating workflow rule' });
  }
};

export const deleteWorkflow = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const workflow = await ApprovalWorkflow.findById(id);
    if (!workflow) {
      res.status(404).json({ success: false, message: 'Workflow rule not found' });
      return;
    }

    await ApprovalWorkflow.findByIdAndDelete(id);

    await logAudit({
      actionType: AUDIT_ACTIONS.WORKFLOW_CONFIG_MODIFIED,
      user: req.user!,
      previousValue: workflow,
      comments: `Admin deleted approval threshold rule: ${workflow.name}`,
      req,
    });

    res.status(200).json({ success: true, message: 'Workflow rule deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting workflow rule' });
  }
};

// ==================== SPENDING ANALYTICS (REAL MONGODB DATA) ====================

export const getAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const isEmployee = req.user!.role === USER_ROLES.EMPLOYEE;
    const matchFilter: any = {};
    if (isEmployee) {
      matchFilter.requester = req.user!._id;
    }

    // 1. Overall Summary Stats
    const totalRequests = await PurchaseRequest.countDocuments(matchFilter);
    const pendingRequests = await PurchaseRequest.countDocuments({
      ...matchFilter,
      status: { $in: [REQUEST_STATUS.PENDING, REQUEST_STATUS.IN_REVIEW] },
    });
    const approvedRequests = await PurchaseRequest.countDocuments({
      ...matchFilter,
      status: REQUEST_STATUS.APPROVED,
    });
    const rejectedRequests = await PurchaseRequest.countDocuments({
      ...matchFilter,
      status: REQUEST_STATUS.REJECTED,
    });

    const approvedSpendingResult = await PurchaseRequest.aggregate([
      { $match: { ...matchFilter, status: REQUEST_STATUS.APPROVED } },
      { $group: { _id: null, total: { $sum: '$totalCost' } } },
    ]);
    const totalApprovedSpending = approvedSpendingResult[0]?.total || 0;

    const totalSpendingRequestedResult = await PurchaseRequest.aggregate([
      { $match: matchFilter },
      { $group: { _id: null, total: { $sum: '$totalCost' } } },
    ]);
    const totalRequestedSpending = totalSpendingRequestedResult[0]?.total || 0;

    const approvalRate = totalRequests > 0 ? Number(((approvedRequests / totalRequests) * 100).toFixed(1)) : 0;
    const avgRequestCost = totalRequests > 0 ? Number((totalRequestedSpending / totalRequests).toFixed(2)) : 0;

    // 2. Monthly Purchase Spending & Trend (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyAggregation = await PurchaseRequest.aggregate([
      {
        $match: {
          ...matchFilter,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          totalAmount: { $sum: '$totalCost' },
          approvedAmount: {
            $sum: {
              $cond: [{ $eq: ['$status', REQUEST_STATUS.APPROVED] }, '$totalCost', 0],
            },
          },
          count: { $sum: 1 },
          approvedCount: {
            $sum: {
              $cond: [{ $eq: ['$status', REQUEST_STATUS.APPROVED] }, 1, 0],
            },
          },
          rejectedCount: {
            $sum: {
              $cond: [{ $eq: ['$status', REQUEST_STATUS.REJECTED] }, 1, 0],
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySpending = monthlyAggregation.map((m) => {
      const monthLabel = `${monthNames[m._id.month - 1]} ${m._id.year}`;
      return {
        month: monthLabel,
        total: m.totalAmount,
        approved: m.approvedAmount,
        count: m.count,
        approvedCount: m.approvedCount,
        rejectedCount: m.rejectedCount,
      };
    });

    // 3. Requests by Department
    const departmentAggregation = await PurchaseRequest.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
          totalSpending: { $sum: '$totalCost' },
          approvedSpending: {
            $sum: {
              $cond: [{ $eq: ['$status', REQUEST_STATUS.APPROVED] }, '$totalCost', 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'departments',
          localField: '_id',
          foreignField: '_id',
          as: 'dept',
        },
      },
      { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          departmentName: { $ifNull: ['$dept.name', 'Unassigned'] },
          count: 1,
          totalSpending: 1,
          approvedSpending: 1,
        },
      },
      { $sort: { totalSpending: -1 } },
    ]);

    // 4. Spending by Category
    const categoryAggregation = await PurchaseRequest.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalSpending: { $sum: '$totalCost' },
          approvedSpending: {
            $sum: {
              $cond: [{ $eq: ['$status', REQUEST_STATUS.APPROVED] }, '$totalCost', 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          categoryName: { $ifNull: ['$cat.name', 'Other'] },
          count: 1,
          totalSpending: 1,
          approvedSpending: 1,
        },
      },
      { $sort: { totalSpending: -1 } },
    ]);

    // 5. Status distribution
    const statusDistribution = [
      { name: 'Approved', value: approvedRequests, color: '#10b981' },
      { name: 'Pending', value: pendingRequests, color: '#f59e0b' },
      { name: 'Rejected', value: rejectedRequests, color: '#ef4444' },
      {
        name: 'Other',
        value: Math.max(0, totalRequests - approvedRequests - pendingRequests - rejectedRequests),
        color: '#6b7280',
      },
    ].filter((s) => s.value > 0);

    // 6. Recent Requests for Dashboard
    const recentRequests = await PurchaseRequest.find(matchFilter)
      .populate('requester', 'name email')
      .populate('department', 'name code')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(6);

    res.status(200).json({
      success: true,
      summary: {
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        totalApprovedSpending,
        totalRequestedSpending,
        approvalRate,
        avgRequestCost,
      },
      monthlySpending,
      departmentStats: departmentAggregation,
      categoryStats: categoryAggregation,
      statusDistribution,
      recentRequests,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error generating analytics',
    });
  }
};

