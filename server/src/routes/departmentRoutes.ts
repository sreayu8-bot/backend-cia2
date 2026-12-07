import { Router } from 'express';
import { getDepartments } from '../controllers/departmentController';
import { authenticateJWT } from '../middleware/auth';

const router = Router();

// Authenticated users can list active departments for request creation
router.get('/', authenticateJWT, getDepartments);

export default router;

