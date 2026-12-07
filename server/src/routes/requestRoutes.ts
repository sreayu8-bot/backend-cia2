import { Router } from 'express';
import {
  createRequest,
  getRequests,
  getRequestById,
  updateRequest,
  cancelRequest,
  approveRequest,
  rejectRequest,
  requestInfo,
  resubmitRequest,
  exportRequestsCsv,
} from '../controllers/requestController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { uploadAttachment } from '../middleware/upload';
import {
  createRequestSchema,
  updateRequestSchema,
  approveRequestSchema,
  rejectRequestSchema,
  requestInfoSchema,
  resubmitRequestSchema,
} from '../validators/requestValidator';
import { USER_ROLES } from '../config/constants';

const router = Router();

// All request routes require authentication
router.use(authenticateJWT);

router.get('/export', exportRequestsCsv);

router.post(
  '/',
  uploadAttachment.single('attachment'),
  validateRequest(createRequestSchema),
  createRequest
);

router.get('/', getRequests);
router.get('/:id', getRequestById);

router.put(
  '/:id',
  uploadAttachment.single('attachment'),
  validateRequest(updateRequestSchema),
  updateRequest
);

router.post('/:id/cancel', cancelRequest);

router.post(
  '/:id/approve',
  authorizeRoles(USER_ROLES.MANAGER, USER_ROLES.ADMIN),
  validateRequest(approveRequestSchema),
  approveRequest
);

router.post(
  '/:id/reject',
  authorizeRoles(USER_ROLES.MANAGER, USER_ROLES.ADMIN),
  validateRequest(rejectRequestSchema),
  rejectRequest
);

router.post(
  '/:id/request-info',
  authorizeRoles(USER_ROLES.MANAGER, USER_ROLES.ADMIN),
  validateRequest(requestInfoSchema),
  requestInfo
);

router.post(
  '/:id/resubmit',
  uploadAttachment.single('attachment'),
  validateRequest(resubmitRequestSchema),
  resubmitRequest
);

export default router;

