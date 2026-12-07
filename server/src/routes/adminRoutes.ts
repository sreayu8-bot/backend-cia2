import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  getAuditLogs,
  getWorkflows,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
  getAnalytics,
} from '../controllers/adminController';
import {
  getAllDepartmentsAdmin,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController';
import {
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';
import { USER_ROLES } from '../config/constants';

const router = Router();

// All admin routes require authentication and ADMIN role (or Manager for analytics if needed)
router.use(authenticateJWT);

// Analytics endpoint - accessible by Admin and Manager (for manager spending summaries)
router.get('/analytics', authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MANAGER, USER_ROLES.EMPLOYEE), getAnalytics);

// Restrict remaining endpoints strictly to Admin
router.use(authorizeRoles(USER_ROLES.ADMIN));

// User Management
router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.patch('/users/:id/status', toggleUserStatus);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

// Approval Workflow Config
router.get('/workflows', getWorkflows);
router.post('/workflows', createWorkflow);
router.put('/workflows/:id', updateWorkflow);
router.delete('/workflows/:id', deleteWorkflow);

// Departments
router.get('/departments', getAllDepartmentsAdmin);
router.post('/departments', createDepartment);
router.put('/departments/:id', updateDepartment);
router.delete('/departments/:id', deleteDepartment);

// Categories
router.get('/categories', getAllCategoriesAdmin);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

export default router;

