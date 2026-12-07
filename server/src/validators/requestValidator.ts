import { z } from 'zod';
import { REQUEST_PRIORITY } from '../config/constants';

export const createRequestSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Request title must be at least 3 characters').max(200),
    itemName: z.string().min(2, 'Item name is required').max(200),
    itemDescription: z.string().min(5, 'Item description must be at least 5 characters'),
    category: z.string().min(1, 'Category is required'),
    quantity: z.coerce.number().int().positive('Quantity must be a positive integer'),
    unitPrice: z.coerce.number().positive('Unit price must be greater than zero'),
    department: z.string().min(1, 'Department is required'),
    priority: z.enum([
      REQUEST_PRIORITY.LOW,
      REQUEST_PRIORITY.MEDIUM,
      REQUEST_PRIORITY.HIGH,
      REQUEST_PRIORITY.URGENT,
    ]).default(REQUEST_PRIORITY.MEDIUM),
    businessJustification: z.string().min(10, 'Business justification must be at least 10 characters'),
    preferredVendor: z.string().min(2, 'Preferred vendor is required'),
    requiredDeliveryDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: 'A valid required delivery date is required',
    }),
  }),
});

export const updateRequestSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200).optional(),
    itemName: z.string().min(2).max(200).optional(),
    itemDescription: z.string().min(5).optional(),
    category: z.string().optional(),
    quantity: z.coerce.number().int().positive().optional(),
    unitPrice: z.coerce.number().positive().optional(),
    department: z.string().optional(),
    priority: z.enum([
      REQUEST_PRIORITY.LOW,
      REQUEST_PRIORITY.MEDIUM,
      REQUEST_PRIORITY.HIGH,
      REQUEST_PRIORITY.URGENT,
    ]).optional(),
    businessJustification: z.string().min(10).optional(),
    preferredVendor: z.string().min(2).optional(),
    requiredDeliveryDate: z.string().optional(),
  }),
});

export const approveRequestSchema = z.object({
  body: z.object({
    comments: z.string().max(500).optional(),
  }),
});

export const rejectRequestSchema = z.object({
  body: z.object({
    reason: z.string().min(5, 'Rejection reason must be at least 5 characters').max(500),
  }),
});

export const requestInfoSchema = z.object({
  body: z.object({
    message: z.string().min(5, 'Clarification request message must be at least 5 characters').max(500),
  }),
});

export const resubmitRequestSchema = z.object({
  body: z.object({
    comments: z.string().min(3, 'Resubmission notes are required').max(500),
    title: z.string().min(3).optional(),
    itemName: z.string().min(2).optional(),
    itemDescription: z.string().min(5).optional(),
    category: z.string().optional(),
    quantity: z.coerce.number().int().positive().optional(),
    unitPrice: z.coerce.number().positive().optional(),
    priority: z.enum([
      REQUEST_PRIORITY.LOW,
      REQUEST_PRIORITY.MEDIUM,
      REQUEST_PRIORITY.HIGH,
      REQUEST_PRIORITY.URGENT,
    ]).optional(),
    businessJustification: z.string().min(10).optional(),
    preferredVendor: z.string().min(2).optional(),
    requiredDeliveryDate: z.string().optional(),
  }),
});

