import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser } from '../models/User';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAudit } from '../services/auditService';
import { AUDIT_ACTIONS, USER_ROLES } from '../config/constants';

const generateToken = (user: IUser): string => {
  const secret = process.env.JWT_SECRET || 'super_secret_purchaserequest_flow_jwt_key_2026';
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as any;
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role,
    },
    secret,
    { expiresIn }
  );
};

export const register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password, department, role, jobTitle, phone } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'A user with this email address already exists.',
      });
      return;
    }

    const assignedRole = role && Object.values(USER_ROLES).includes(role) ? role : USER_ROLES.EMPLOYEE;

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password,
      department: department || null,
      role: assignedRole,
      jobTitle: jobTitle || '',
      phone: phone || '',
    });

    await newUser.save();
    const populatedUser = await User.findById(newUser._id).populate('department');

    const token = generateToken(newUser);

    // Audit log
    await logAudit({
      actionType: AUDIT_ACTIONS.USER_CREATED,
      user: newUser,
      newValue: { id: newUser._id, email: newUser.email, role: newUser.role },
      comments: `New user registration: ${newUser.name} (${newUser.role})`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: populatedUser!._id,
        name: populatedUser!.name,
        email: populatedUser!.email,
        role: populatedUser!.role,
        department: populatedUser!.department,
        jobTitle: populatedUser!.jobTitle,
        phone: populatedUser!.phone,
        avatar: populatedUser!.avatar,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error registering user',
    });
  }
};

export const login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate('department');

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Contact an administrator.',
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
      return;
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        jobTitle: user.jobTitle,
        phone: user.phone,
        avatar: user.avatar,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error logging in',
    });
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user!._id).populate('department').populate('manager', 'name email');
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error fetching user profile',
    });
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, phone, jobTitle, department } = req.body;
    const user = await User.findById(req.user!._id);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const previousValue = { name: user.name, phone: user.phone, jobTitle: user.jobTitle };

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (jobTitle !== undefined) user.jobTitle = jobTitle;
    if (department) user.department = department;

    await user.save();
    const updatedUser = await User.findById(user._id).populate('department');

    await logAudit({
      actionType: AUDIT_ACTIONS.USER_STATUS_CHANGED,
      user: req.user!,
      previousValue,
      newValue: { name: user.name, phone: user.phone, jobTitle: user.jobTitle },
      comments: 'User updated personal profile information',
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error updating profile',
    });
  }
};

export const changePassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user!._id).select('+password');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(400).json({
        success: false,
        message: 'Current password does not match.',
      });
      return;
    }

    user.password = newPassword;
    await user.save();

    await logAudit({
      actionType: AUDIT_ACTIONS.USER_STATUS_CHANGED,
      user: req.user!,
      comments: 'User changed account password',
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error updating password',
    });
  }
};

export const logout = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

