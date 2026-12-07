import { Response } from 'express';
import { Category } from '../models/Category';
import { PurchaseRequest } from '../models/PurchaseRequest';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAudit } from '../services/auditService';
import { AUDIT_ACTIONS } from '../config/constants';

export const getCategories = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.status(200).json({ success: true, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching categories' });
  }
};

export const getAllCategoriesAdmin = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json({ success: true, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching categories' });
  }
};

export const createCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, code, description } = req.body;

    const existing = await Category.findOne({
      $or: [{ name: new RegExp(`^${name}$`, 'i') }, { code: code.toUpperCase() }],
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'Category with this name or code already exists' });
      return;
    }

    const cat = new Category({
      name,
      code: code.toUpperCase(),
      description,
    });

    await cat.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.CATEGORY_CREATED,
      user: req.user!,
      newValue: cat,
      comments: `Admin created category: ${cat.name} (${cat.code})`,
      req,
    });

    res.status(201).json({ success: true, message: 'Category created successfully', category: cat });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error creating category' });
  }
};

export const updateCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, code, description, isActive } = req.body;

    const cat = await Category.findById(id);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    const previousValue = cat.toObject();

    if (name) cat.name = name;
    if (code) cat.code = code.toUpperCase();
    if (description !== undefined) cat.description = description;
    if (isActive !== undefined) cat.isActive = isActive;

    await cat.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.CATEGORY_UPDATED,
      user: req.user!,
      previousValue,
      newValue: cat,
      comments: `Admin updated category: ${cat.name}`,
      req,
    });

    res.status(200).json({ success: true, message: 'Category updated successfully', category: cat });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating category' });
  }
};

export const deleteCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const cat = await Category.findById(id);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    // Safety: prevent deleting if requests exist
    const prCount = await PurchaseRequest.countDocuments({ category: id });
    if (prCount > 0) {
      cat.isActive = false;
      await cat.save();
      res.status(200).json({
        success: true,
        message: `Category is used in ${prCount} purchase requests. It has been deactivated instead of deleted to protect audit history.`,
      });
      return;
    }

    await Category.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting category' });
  }
};

