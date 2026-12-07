import { Response } from 'express';
import { Department } from '../models/Department';
import { PurchaseRequest } from '../models/PurchaseRequest';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAudit } from '../services/auditService';
import { AUDIT_ACTIONS } from '../config/constants';

export const getDepartments = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const departments = await Department.find({ isActive: true })
      .populate('manager', 'name email')
      .sort({ name: 1 });
    res.status(200).json({ success: true, departments });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching departments' });
  }
};

export const getAllDepartmentsAdmin = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const departments = await Department.find()
      .populate('manager', 'name email')
      .sort({ name: 1 });
    res.status(200).json({ success: true, departments });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching departments' });
  }
};

export const createDepartment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, code, description, manager, budget } = req.body;

    const existing = await Department.findOne({
      $or: [{ name: new RegExp(`^${name}$`, 'i') }, { code: code.toUpperCase() }],
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'Department with this name or code already exists' });
      return;
    }

    const dept = new Department({
      name,
      code: code.toUpperCase(),
      description,
      manager: manager || null,
      budget: budget ? Number(budget) : 1000000,
    });

    await dept.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.DEPARTMENT_CREATED,
      user: req.user!,
      newValue: dept,
      comments: `Admin created department: ${dept.name} (${dept.code})`,
      req,
    });

    res.status(201).json({ success: true, message: 'Department created successfully', department: dept });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error creating department' });
  }
};

export const updateDepartment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, code, description, manager, budget, isActive } = req.body;

    const dept = await Department.findById(id);
    if (!dept) {
      res.status(404).json({ success: false, message: 'Department not found' });
      return;
    }

    const previousValue = dept.toObject();

    if (name) dept.name = name;
    if (code) dept.code = code.toUpperCase();
    if (description !== undefined) dept.description = description;
    if (manager !== undefined) dept.manager = manager || null;
    if (budget !== undefined) dept.budget = Number(budget);
    if (isActive !== undefined) dept.isActive = isActive;

    await dept.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.DEPARTMENT_UPDATED,
      user: req.user!,
      previousValue,
      newValue: dept,
      comments: `Admin updated department: ${dept.name}`,
      req,
    });

    res.status(200).json({ success: true, message: 'Department updated successfully', department: dept });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating department' });
  }
};

export const deleteDepartment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const dept = await Department.findById(id);
    if (!dept) {
      res.status(404).json({ success: false, message: 'Department not found' });
      return;
    }

    // Safety: prevent deletion if requests exist for this department
    const prCount = await PurchaseRequest.countDocuments({ department: id });
    if (prCount > 0) {
      dept.isActive = false;
      await dept.save();
      res.status(200).json({
        success: true,
        message: `Department is associated with ${prCount} purchase requests. It has been deactivated instead of deleted to protect audit integrity.`,
      });
      return;
    }

    await Department.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Department deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting department' });
  }
};

