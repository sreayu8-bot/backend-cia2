import { Response } from 'express';
import { PurchaseRequest, IPurchaseRequest } from '../models/PurchaseRequest';
import { Department } from '../models/Department';
import { Category } from '../models/Category';
import { ApprovalAction } from '../models/ApprovalAction';
import { AuditLog } from '../models/AuditLog';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAudit } from '../services/auditService';
import { createNotification, notifyRole } from '../services/notificationService';
import { getWorkflowForAmount } from '../services/workflowService';
import { AUDIT_ACTIONS, REQUEST_STATUS, USER_ROLES } from '../config/constants';
import mongoose from 'mongoose';

// Generate PR number: PR-YYYY-XXXX (e.g., PR-2026-0001)
const generatePrNumber = async (): Promise<string> => {
  const currentYear = new Date().getFullYear();
  const prefix = `PR-${currentYear}-`;

  // Find the highest sequence number for this year
  const latestPr = await PurchaseRequest.findOne({
    prNumber: { $regex: `^${prefix}` },
  })
    .sort({ prNumber: -1 })
    .select('prNumber');

  let seq = 1;
  if (latestPr && latestPr.prNumber) {
    const parts = latestPr.prNumber.split('-');
    if (parts.length === 3) {
      const parsed = parseInt(parts[2], 10);
      if (!isNaN(parsed)) {
        seq = parsed + 1;
      }
    }
  }

  return `${prefix}${String(seq).padStart(4, '0')}`;
};

export const createRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      title,
      itemName,
      itemDescription,
      category,
      quantity,
      unitPrice,
      department,
      priority,
      businessJustification,
      preferredVendor,
      requiredDeliveryDate,
    } = req.body;

    const prNumber = await generatePrNumber();
    const totalCost = Number((Number(quantity) * Number(unitPrice)).toFixed(2));

    // Resolve category and department names for quick lookup
    const catDoc = await Category.findById(category);
    const deptDoc = await Department.findById(department);

    // Determine workflow based on amount
    const { workflow, steps } = await getWorkflowForAmount(totalCost);
    const totalSteps = steps.length;
    const initialApproverRole = steps[0]?.role || 'manager';

    let attachmentUrl = '';
    let attachmentName = '';
    let attachmentSize = 0;

    if (req.file) {
      attachmentUrl = `/uploads/${req.file.filename}`;
      attachmentName = req.file.originalname;
      attachmentSize = req.file.size;
    }

    const newRequest = new PurchaseRequest({
      prNumber,
      title,
      itemName,
      itemDescription,
      category,
      categoryName: catDoc ? catDoc.name : '',
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
      totalCost,
      department,
      departmentName: deptDoc ? deptDoc.name : '',
      priority,
      businessJustification,
      preferredVendor,
      requiredDeliveryDate: new Date(requiredDeliveryDate),
      attachmentUrl,
      attachmentName,
      attachmentSize,
      requester: req.user!._id,
      status: REQUEST_STATUS.PENDING,
      currentStep: 1,
      totalSteps,
      currentApproverRole: initialApproverRole,
      workflowId: workflow ? workflow._id : undefined,
    });

    await newRequest.save();

    // Record submission approval action
    await ApprovalAction.create({
      purchaseRequest: newRequest._id,
      approver: req.user!._id,
      approverName: req.user!.name,
      approverEmail: req.user!.email,
      roleAtApproval: req.user!.role,
      action: 'submitted',
      stepNumber: 0,
      comments: 'Initial purchase request submission',
    });

    // Record audit log
    await logAudit({
      actionType: AUDIT_ACTIONS.REQUEST_CREATED,
      user: req.user!,
      request: newRequest,
      prNumber: newRequest.prNumber,
      newValue: {
        prNumber: newRequest.prNumber,
        title: newRequest.title,
        totalCost: newRequest.totalCost,
        status: newRequest.status,
      },
      comments: `Purchase request ${newRequest.prNumber} created and submitted for ₹${totalCost.toLocaleString('en-IN')}`,
      req,
    });

    // Notify approver / manager
    await notifyRole(initialApproverRole, department, {
      senderId: req.user!._id,
      type: 'APPROVAL_REQUIRED',
      title: `New Purchase Request ${newRequest.prNumber}`,
      message: `${req.user!.name} submitted ${newRequest.title} for approval (₹${totalCost.toLocaleString('en-IN')}).`,
      requestId: newRequest._id,
      prNumber: newRequest.prNumber,
    });

    res.status(201).json({
      success: true,
      message: `Purchase request ${newRequest.prNumber} created successfully`,
      request: newRequest,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error creating purchase request',
    });
  }
};

export const getRequests = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      status,
      category,
      department,
      priority,
      search,
      startDate,
      endDate,
      sortBy = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    const query: any = {};

    // Role-based filtering:
    // Employee only sees own requests
    // Manager sees all requests if approver, or can see company requests
    // Admin sees all
    if (req.user!.role === USER_ROLES.EMPLOYEE) {
      query.requester = req.user!._id;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (category && category !== 'all') {
      query.category = category;
    }

    if (department && department !== 'all') {
      query.department = department;
    }

    if (priority && priority !== 'all') {
      query.priority = priority;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    if (search) {
      const searchRegex = new RegExp(String(search).trim(), 'i');
      query.$or = [
        { prNumber: searchRegex },
        { title: searchRegex },
        { itemName: searchRegex },
        { preferredVendor: searchRegex },
      ];
    }

    const sortOrder = order === 'asc' ? 1 : -1;
    const sortField = (sortBy as string) || 'createdAt';
    const sortOptions: any = { [sortField]: sortOrder };

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit as string, 10) || 10);
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await PurchaseRequest.countDocuments(query);
    const requests = await PurchaseRequest.find(query)
      .populate('requester', 'name email role department')
      .populate('department', 'name code')
      .populate('category', 'name code')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    const totalPages = Math.ceil(totalCount / limitNum);

    res.status(200).json({
      success: true,
      data: requests,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error fetching purchase requests',
    });
  }
};

export const getRequestById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);

    let query: any = {};
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: id };
    } else {
      query = { prNumber: id.toUpperCase() };
    }

    const request = await PurchaseRequest.findOne(query)
      .populate('requester', 'name email role phone jobTitle department')
      .populate('department', 'name code budget spent')
      .populate('category', 'name code')
      .populate('workflowId');

    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    // Role check: Employee can only see own requests
    if (
      req.user!.role === USER_ROLES.EMPLOYEE &&
      String((request.requester as any)._id || request.requester) !== String(req.user!._id)
    ) {
      res.status(403).json({ success: false, message: 'Unauthorized access to this purchase request' });
      return;
    }

    // Retrieve approval actions history
    const approvalActions = await ApprovalAction.find({ purchaseRequest: request._id })
      .populate('approver', 'name email role')
      .sort({ createdAt: 1 });

    // Retrieve audit logs for this specific request
    const auditLogs = await AuditLog.find({
      $or: [{ request: request._id }, { prNumber: request.prNumber }],
    }).sort({ createdAt: -1 });

    // Get workflow step definitions for UI timeline visualization
    const { steps } = await getWorkflowForAmount(request.totalCost);

    res.status(200).json({
      success: true,
      request,
      approvalActions,
      auditLogs,
      workflowSteps: steps,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error fetching purchase request details',
    });
  }
};

export const updateRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const request = await PurchaseRequest.findById(id);

    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    // Only requester or admin can edit
    const isOwner = String(request.requester) === String(req.user!._id);
    const isAdmin = req.user!.role === USER_ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      res.status(403).json({ success: false, message: 'Unauthorized to edit this request' });
      return;
    }

    // Cannot edit approved or cancelled requests
    if (request.status === REQUEST_STATUS.APPROVED) {
      res.status(400).json({
        success: false,
        message: 'Approved purchase requests cannot be edited. A new request must be created.',
      });
      return;
    }

    if (request.status === REQUEST_STATUS.CANCELLED) {
      res.status(400).json({
        success: false,
        message: 'Cancelled purchase requests cannot be edited.',
      });
      return;
    }

    const previousValue = {
      title: request.title,
      itemName: request.itemName,
      itemDescription: request.itemDescription,
      quantity: request.quantity,
      unitPrice: request.unitPrice,
      totalCost: request.totalCost,
      priority: request.priority,
      preferredVendor: request.preferredVendor,
      requiredDeliveryDate: request.requiredDeliveryDate,
    };

    const updates = req.body;
    if (updates.title) request.title = updates.title;
    if (updates.itemName) request.itemName = updates.itemName;
    if (updates.itemDescription) request.itemDescription = updates.itemDescription;
    if (updates.priority) request.priority = updates.priority;
    if (updates.preferredVendor) request.preferredVendor = updates.preferredVendor;
    if (updates.businessJustification) request.businessJustification = updates.businessJustification;
    if (updates.requiredDeliveryDate) request.requiredDeliveryDate = new Date(updates.requiredDeliveryDate);

    if (updates.quantity || updates.unitPrice) {
      const q = updates.quantity !== undefined ? Number(updates.quantity) : request.quantity;
      const p = updates.unitPrice !== undefined ? Number(updates.unitPrice) : request.unitPrice;
      request.quantity = q;
      request.unitPrice = p;
      request.totalCost = Number((q * p).toFixed(2));

      // Re-evaluate workflow if cost changed
      const { workflow, steps } = await getWorkflowForAmount(request.totalCost);
      request.totalSteps = steps.length;
      request.workflowId = workflow ? workflow._id : undefined;
    }

    if (req.file) {
      request.attachmentUrl = `/uploads/${req.file.filename}`;
      request.attachmentName = req.file.originalname;
      request.attachmentSize = req.file.size;
    }

    await request.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.REQUEST_EDITED,
      user: req.user!,
      request,
      prNumber: request.prNumber,
      previousValue,
      newValue: {
        title: request.title,
        itemName: request.itemName,
        quantity: request.quantity,
        unitPrice: request.unitPrice,
        totalCost: request.totalCost,
      },
      comments: `Purchase request ${request.prNumber} edited by ${req.user!.name}`,
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Purchase request updated successfully',
      request,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error updating purchase request',
    });
  }
};

export const cancelRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const request = await PurchaseRequest.findById(id);

    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    const isOwner = String(request.requester) === String(req.user!._id);
    const isAdmin = req.user!.role === USER_ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      res.status(403).json({ success: false, message: 'Only the requester or an administrator can cancel this request.' });
      return;
    }

    if (request.status === REQUEST_STATUS.APPROVED) {
      res.status(400).json({
        success: false,
        message: 'Cannot cancel a purchase request that has already been approved.',
      });
      return;
    }

    const previousStatus = request.status;
    request.status = REQUEST_STATUS.CANCELLED;
    await request.save();

    await ApprovalAction.create({
      purchaseRequest: request._id,
      approver: req.user!._id,
      approverName: req.user!.name,
      approverEmail: req.user!.email,
      roleAtApproval: req.user!.role,
      action: 'cancelled',
      stepNumber: request.currentStep,
      comments: req.body.comments || 'Request cancelled by user',
    });

    await logAudit({
      actionType: AUDIT_ACTIONS.REQUEST_CANCELLED,
      user: req.user!,
      request,
      prNumber: request.prNumber,
      previousValue: { status: previousStatus },
      newValue: { status: REQUEST_STATUS.CANCELLED },
      comments: `Purchase request ${request.prNumber} cancelled. Reason: ${req.body.comments || 'Cancelled by requester'}`,
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Purchase request cancelled successfully',
      request,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error cancelling purchase request',
    });
  }
};

export const approveRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { comments = '' } = req.body;

    const request = await PurchaseRequest.findById(id).populate('requester');
    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    if (request.status === REQUEST_STATUS.APPROVED) {
      res.status(400).json({ success: false, message: 'Request is already approved' });
      return;
    }

    if (request.status === REQUEST_STATUS.REJECTED || request.status === REQUEST_STATUS.CANCELLED) {
      res.status(400).json({
        success: false,
        message: `Cannot approve a request with status "${request.status}". It must be active or resubmitted.`,
      });
      return;
    }

    // Role verification
    const userRole = req.user!.role;
    const isAdmin = userRole === USER_ROLES.ADMIN;
    const isCurrentApproverRole = userRole === request.currentApproverRole;

    if (!isAdmin && !isCurrentApproverRole) {
      res.status(403).json({
        success: false,
        message: `Current stage requires authorization from a user with "${request.currentApproverRole}" role.`,
      });
      return;
    }

    const { steps } = await getWorkflowForAmount(request.totalCost);
    const currentStepIndex = request.currentStep;
    const isLastStep = currentStepIndex >= request.totalSteps;

    const previousValue = {
      status: request.status,
      currentStep: request.currentStep,
      currentApproverRole: request.currentApproverRole,
    };

    if (isLastStep) {
      // Final Approval
      request.status = REQUEST_STATUS.APPROVED;
      request.rejectionReason = '';
      request.infoRequestedMessage = '';

      // Update department spent amount
      await Department.findByIdAndUpdate(request.department, {
        $inc: { spent: request.totalCost },
      });

      await request.save();

      // Record approval action
      await ApprovalAction.create({
        purchaseRequest: request._id,
        approver: req.user!._id,
        approverName: req.user!.name,
        approverEmail: req.user!.email,
        roleAtApproval: req.user!.role,
        action: 'approved',
        stepNumber: currentStepIndex,
        comments: comments || 'Final approval granted.',
      });

      // Audit log
      await logAudit({
        actionType: AUDIT_ACTIONS.REQUEST_APPROVED,
        user: req.user!,
        request,
        prNumber: request.prNumber,
        previousValue,
        newValue: { status: REQUEST_STATUS.APPROVED },
        comments: `Purchase request ${request.prNumber} received final approval from ${req.user!.name} (${req.user!.role}). ${comments}`,
        req,
      });

      // Notify employee
      await createNotification({
        recipientId: (request.requester as any)._id || request.requester,
        senderId: req.user!._id,
        type: 'REQUEST_APPROVED',
        title: `Purchase Request ${request.prNumber} Approved!`,
        message: `Great news! Your request "${request.title}" for ₹${request.totalCost.toLocaleString('en-IN')} has received final approval.`,
        requestId: request._id,
        prNumber: request.prNumber,
      });
    } else {
      // Advance to next step
      const nextStepIndex = currentStepIndex + 1;
      const nextStep = steps[nextStepIndex - 1] || steps[steps.length - 1];

      request.currentStep = nextStepIndex;
      request.currentApproverRole = nextStep.role;
      request.status = REQUEST_STATUS.IN_REVIEW;
      await request.save();

      // Record intermediate approval action
      await ApprovalAction.create({
        purchaseRequest: request._id,
        approver: req.user!._id,
        approverName: req.user!.name,
        approverEmail: req.user!.email,
        roleAtApproval: req.user!.role,
        action: 'approved',
        stepNumber: currentStepIndex,
        comments: comments || `Step ${currentStepIndex} approved. Forwarded to ${nextStep.role}.`,
      });

      // Audit log
      await logAudit({
        actionType: AUDIT_ACTIONS.REQUEST_APPROVED,
        user: req.user!,
        request,
        prNumber: request.prNumber,
        previousValue,
        newValue: {
          currentStep: nextStepIndex,
          currentApproverRole: nextStep.role,
          status: REQUEST_STATUS.IN_REVIEW,
        },
        comments: `Step ${currentStepIndex} approved by ${req.user!.name}. Forwarded to ${nextStep.role} for next review.`,
        req,
      });

      // Notify next approvers
      await notifyRole(nextStep.role, request.department, {
        senderId: req.user!._id,
        type: 'APPROVAL_REQUIRED',
        title: `Approval Needed: ${request.prNumber}`,
        message: `Purchase request "${request.title}" (₹${request.totalCost.toLocaleString('en-IN')}) requires your approval.`,
        requestId: request._id,
        prNumber: request.prNumber,
      });
    }

    res.status(200).json({
      success: true,
      message: isLastStep ? 'Purchase request has been fully approved.' : 'Request step approved and forwarded to next approver.',
      request,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error approving purchase request',
    });
  }
};

export const rejectRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || reason.trim().length < 5) {
      res.status(400).json({
        success: false,
        message: 'A mandatory rejection reason of at least 5 characters is required.',
      });
      return;
    }

    const request = await PurchaseRequest.findById(id).populate('requester');
    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    const userRole = req.user!.role;
    if (userRole !== USER_ROLES.ADMIN && userRole !== USER_ROLES.MANAGER) {
      res.status(403).json({
        success: false,
        message: 'Only managers or administrators have authority to reject purchase requests.',
      });
      return;
    }

    const previousValue = { status: request.status, rejectionReason: request.rejectionReason };

    request.status = REQUEST_STATUS.REJECTED;
    request.rejectionReason = reason;
    await request.save();

    // Record action
    await ApprovalAction.create({
      purchaseRequest: request._id,
      approver: req.user!._id,
      approverName: req.user!.name,
      approverEmail: req.user!.email,
      roleAtApproval: req.user!.role,
      action: 'rejected',
      stepNumber: request.currentStep,
      comments: reason,
    });

    // Audit log
    await logAudit({
      actionType: AUDIT_ACTIONS.REQUEST_REJECTED,
      user: req.user!,
      request,
      prNumber: request.prNumber,
      previousValue,
      newValue: { status: REQUEST_STATUS.REJECTED, rejectionReason: reason },
      comments: `Purchase request ${request.prNumber} rejected by ${req.user!.name}. Reason: ${reason}`,
      req,
    });

    // Notify requester
    await createNotification({
      recipientId: (request.requester as any)._id || request.requester,
      senderId: req.user!._id,
      type: 'REQUEST_REJECTED',
      title: `Purchase Request ${request.prNumber} Rejected`,
      message: `Your request "${request.title}" was rejected. Reason: "${reason}". You may review and resubmit.`,
      requestId: request._id,
      prNumber: request.prNumber,
    });

    res.status(200).json({
      success: true,
      message: 'Purchase request rejected successfully',
      request,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error rejecting purchase request',
    });
  }
};

export const requestInfo = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    const request = await PurchaseRequest.findById(id).populate('requester');
    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    const previousValue = { status: request.status, infoRequestedMessage: request.infoRequestedMessage };

    request.status = REQUEST_STATUS.INFO_REQUESTED;
    request.infoRequestedMessage = message;
    await request.save();

    await ApprovalAction.create({
      purchaseRequest: request._id,
      approver: req.user!._id,
      approverName: req.user!.name,
      approverEmail: req.user!.email,
      roleAtApproval: req.user!.role,
      action: 'info_requested',
      stepNumber: request.currentStep,
      comments: message,
    });

    await logAudit({
      actionType: AUDIT_ACTIONS.REQUEST_INFO_REQUESTED,
      user: req.user!,
      request,
      prNumber: request.prNumber,
      previousValue,
      newValue: { status: REQUEST_STATUS.INFO_REQUESTED, infoRequestedMessage: message },
      comments: `Clarification requested by ${req.user!.name}: "${message}"`,
      req,
    });

    // Notify requester
    await createNotification({
      recipientId: (request.requester as any)._id || request.requester,
      senderId: req.user!._id,
      type: 'INFO_REQUESTED',
      title: `Additional Information Needed for ${request.prNumber}`,
      message: `${req.user!.name} requested more information on "${request.title}": "${message}"`,
      requestId: request._id,
      prNumber: request.prNumber,
    });

    res.status(200).json({
      success: true,
      message: 'Clarification request sent to the requester',
      request,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error requesting information',
    });
  }
};

export const resubmitRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { comments, title, itemName, itemDescription, quantity, unitPrice, priority, businessJustification, preferredVendor, requiredDeliveryDate } = req.body;

    const request = await PurchaseRequest.findById(id);
    if (!request) {
      res.status(404).json({ success: false, message: 'Purchase request not found' });
      return;
    }

    const isOwner = String(request.requester) === String(req.user!._id);
    if (!isOwner && req.user!.role !== USER_ROLES.ADMIN) {
      res.status(403).json({ success: false, message: 'Only the requester can resubmit this purchase request.' });
      return;
    }

    if (request.status !== REQUEST_STATUS.REJECTED && request.status !== REQUEST_STATUS.INFO_REQUESTED) {
      res.status(400).json({
        success: false,
        message: 'Only rejected requests or requests requiring information can be resubmitted.',
      });
      return;
    }

    const previousValue = {
      status: request.status,
      totalCost: request.totalCost,
      currentStep: request.currentStep,
    };

    if (title) request.title = title;
    if (itemName) request.itemName = itemName;
    if (itemDescription) request.itemDescription = itemDescription;
    if (priority) request.priority = priority;
    if (businessJustification) request.businessJustification = businessJustification;
    if (preferredVendor) request.preferredVendor = preferredVendor;
    if (requiredDeliveryDate) request.requiredDeliveryDate = new Date(requiredDeliveryDate);

    if (quantity || unitPrice) {
      const q = quantity !== undefined ? Number(quantity) : request.quantity;
      const p = unitPrice !== undefined ? Number(unitPrice) : request.unitPrice;
      request.quantity = q;
      request.unitPrice = p;
      request.totalCost = Number((q * p).toFixed(2));
    }

    // Determine workflow afresh
    const { workflow, steps } = await getWorkflowForAmount(request.totalCost);
    request.totalSteps = steps.length;
    request.currentStep = 1;
    request.currentApproverRole = steps[0]?.role || 'manager';
    request.status = REQUEST_STATUS.PENDING;
    request.rejectionReason = '';
    request.infoRequestedMessage = '';
    request.workflowId = workflow ? workflow._id : undefined;

    await request.save();

    await ApprovalAction.create({
      purchaseRequest: request._id,
      approver: req.user!._id,
      approverName: req.user!.name,
      approverEmail: req.user!.email,
      roleAtApproval: req.user!.role,
      action: 'resubmitted',
      stepNumber: 1,
      comments: comments || 'Request revised and resubmitted for approval.',
    });

    await logAudit({
      actionType: AUDIT_ACTIONS.REQUEST_RESUBMITTED,
      user: req.user!,
      request,
      prNumber: request.prNumber,
      previousValue,
      newValue: { status: REQUEST_STATUS.PENDING, totalCost: request.totalCost },
      comments: `Purchase request ${request.prNumber} resubmitted by ${req.user!.name}. Note: ${comments}`,
      req,
    });

    // Notify approver
    await notifyRole(request.currentApproverRole, request.department, {
      senderId: req.user!._id,
      type: 'REQUEST_RESUBMITTED',
      title: `Purchase Request ${request.prNumber} Resubmitted`,
      message: `${req.user!.name} revised and resubmitted "${request.title}" (₹${request.totalCost.toLocaleString('en-IN')}).`,
      requestId: request._id,
      prNumber: request.prNumber,
    });

    res.status(200).json({
      success: true,
      message: 'Purchase request resubmitted successfully for review.',
      request,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error resubmitting purchase request',
    });
  }
};

export const exportRequestsCsv = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const query: any = {};
    if (req.user!.role === USER_ROLES.EMPLOYEE) {
      query.requester = req.user!._id;
    }

    const requests = await PurchaseRequest.find(query)
      .populate('requester', 'name email')
      .populate('department', 'name code')
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    const headers = [
      'PR Number',
      'Title',
      'Item Name',
      'Category',
      'Department',
      'Requester Name',
      'Requester Email',
      'Quantity',
      'Unit Price (INR)',
      'Total Cost (INR)',
      'Priority',
      'Status',
      'Preferred Vendor',
      'Required Delivery Date',
      'Created Date',
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = requests.map((r: any) => [
      escapeCsv(r.prNumber),
      escapeCsv(r.title),
      escapeCsv(r.itemName),
      escapeCsv(r.categoryName || (r.category && r.category.name) || ''),
      escapeCsv(r.departmentName || (r.department && r.department.name) || ''),
      escapeCsv(r.requester && r.requester.name ? r.requester.name : ''),
      escapeCsv(r.requester && r.requester.email ? r.requester.email : ''),
      r.quantity,
      r.unitPrice,
      r.totalCost,
      escapeCsv(r.priority),
      escapeCsv(r.status),
      escapeCsv(r.preferredVendor),
      escapeCsv(r.requiredDeliveryDate ? new Date(r.requiredDeliveryDate).toISOString().split('T')[0] : ''),
      escapeCsv(r.createdAt ? new Date(r.createdAt).toISOString().split('T')[0] : ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="PurchaseRequests_${new Date().toISOString().split('T')[0]}.csv"`);
    res.status(200).send(csvContent);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error exporting CSV',
    });
  }
};
