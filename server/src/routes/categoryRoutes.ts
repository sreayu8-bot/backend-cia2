import { Router } from 'express';
import { getCategories } from '../controllers/categoryController';
import { authenticateJWT } from '../middleware/auth';

const router = Router();

// Authenticated users can list active categories for request creation
router.get('/', authenticateJWT, getCategories);

export default router;

