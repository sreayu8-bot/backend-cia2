import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  FileText,
  Upload,
  Calendar,
  IndianRupee,
  AlertCircle,
  CheckCircle,
  Building,
  Tags,
  Truck,
  Sparkles,
} from 'lucide-react';
import { api, formatCurrency } from '../services/api';
import { Department, Category } from '../types';
import toast from 'react-hot-toast';

const createPrSchema = z.object({
  title: z.string().min(3, 'Request title must be at least 3 characters').max(200),
  itemName: z.string().min(2, 'Item name is required').max(200),
  itemDescription: z.string().min(5, 'Item description must be at least 5 characters'),
  category: z.string().min(1, 'Please select a purchase category'),
  quantity: z.coerce.number().int().positive('Quantity must be at least 1'),
  unitPrice: z.coerce.number().positive('Unit price must be greater than zero'),
  department: z.string().min(1, 'Please select your department'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  businessJustification: z.string().min(10, 'Business justification must be at least 10 characters'),
  preferredVendor: z.string().min(2, 'Preferred vendor name is required'),
  requiredDeliveryDate: z.string().min(1, 'Delivery date is required'),
});

type CreatePrFormValues = z.infer<typeof createPrSchema>;

export const CreateRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreatePrFormValues>({
    resolver: zodResolver(createPrSchema),
    defaultValues: {
      priority: 'medium',
      quantity: 1,
      unitPrice: 0,
      requiredDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    },
  });

  const quantity = watch('quantity') || 0;
  const unitPrice = watch('unitPrice') || 0;
  const totalCost = Number((Number(quantity) * Number(unitPrice)).toFixed(2));

  // Load departments & categories
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [deptRes, catRes] = await Promise.all([
          api.get('/departments'),
          api.get('/categories'),
        ]);
        if (deptRes.data.success) setDepartments(deptRes.data.departments || []);
        if (catRes.data.success) setCategories(catRes.data.categories || []);
      } catch (err) {
        console.error('Error fetching form metadata:', err);
      }
    };
    fetchMetadata();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size exceeds the 10MB limit.');
        return;
      }
      setSelectedFile(file);
    }
  };

  const onSubmit = async (data: CreatePrFormValues) => {
    try {
      setIsSubmitting(true);
      const formData = new FormData();

      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, String(value));
      });

      if (selectedFile) {
        formData.append('attachment', selectedFile);
      }

      const res = await api.post('/requests', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        toast.success(`Purchase request ${res.data.request?.prNumber || ''} submitted successfully!`);
        navigate(`/requests/${res.data.request?._id || ''}`);
      }
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.message || 'Failed to submit purchase request';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <FileText className="w-6 h-6 text-brand-600" />
          <span>Create Purchase Request</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Submit a new requisition for company procurement and approval review
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: Basic Information */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 border-b border-slate-100 pb-3">
            <Sparkles className="w-4 h-4 text-brand-600" />
            <span>Requisition Overview</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Request Title *
              </label>
              <input
                type="text"
                {...register('title')}
                placeholder="e.g. Ergonomic 4K Monitors for Engineering Workstations"
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                  errors.title ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                }`}
              />
              {errors.title && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.title.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Item / Service Name *
              </label>
              <input
                type="text"
                {...register('itemName')}
                placeholder="e.g. Dell U3223QE 4K USB-C Hub Display"
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                  errors.itemName ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                }`}
              />
              {errors.itemName && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.itemName.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Purchase Category *
              </label>
              <div className="relative">
                <Tags className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  {...register('category')}
                  className={`w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                    errors.category ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                  }`}
                >
                  <option value="">Select Category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name} ({cat.code})
                    </option>
                  ))}
                </select>
              </div>
              {errors.category && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.category.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Detailed Item Description *
              </label>
              <textarea
                rows={3}
                {...register('itemDescription')}
                placeholder="Include model specifications, dimensions, licensing terms, version numbers, or part identifiers..."
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                  errors.itemDescription ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                }`}
              />
              {errors.itemDescription && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.itemDescription.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Financial Calculation */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 border-b border-slate-100 pb-3">
            <IndianRupee className="w-4 h-4 text-emerald-600" />
            <span>Pricing & Quantity (Automatic Cost Calculation)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                {...register('quantity')}
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 font-semibold ${
                  errors.quantity ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                }`}
              />
              {errors.quantity && (
                <p className="text-xs text-rose-500 mt-1">{errors.quantity.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Unit Price (₹ INR) *
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                {...register('unitPrice')}
                placeholder="0.00"
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 font-semibold ${
                  errors.unitPrice ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                }`}
              />
              {errors.unitPrice && (
                <p className="text-xs text-rose-500 mt-1">{errors.unitPrice.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Total Estimated Cost
              </label>
              <div className="px-3.5 py-2.5 text-sm bg-emerald-50/70 border border-emerald-200 rounded-xl font-bold text-emerald-800 flex items-center justify-between">
                <span>{formatCurrency(totalCost)}</span>
                <span className="text-[10px] uppercase tracking-wider bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">
                  Auto Calc
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Department, Vendor & Justification */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 border-b border-slate-100 pb-3">
            <Building className="w-4 h-4 text-blue-600" />
            <span>Department, Vendor & Business Justification</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Charging Department *
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  {...register('department')}
                  className={`w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                    errors.department ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                  }`}
                >
                  <option value="">Select Department...</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name} ({dept.code})
                    </option>
                  ))}
                </select>
              </div>
              {errors.department && (
                <p className="text-xs text-rose-500 mt-1">{errors.department.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Priority Level *
              </label>
              <select
                {...register('priority')}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 font-medium"
              >
                <option value="low">Low Priority (Routine stock)</option>
                <option value="medium">Medium Priority (Standard workflow)</option>
                <option value="high">High Priority (Time sensitive)</option>
                <option value="urgent">Urgent Priority (Critical blocker)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Preferred Vendor / Supplier *
              </label>
              <div className="relative">
                <Truck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  {...register('preferredVendor')}
                  placeholder="e.g. Dell Direct India / Amazon Business"
                  className={`w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                    errors.preferredVendor ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                  }`}
                />
              </div>
              {errors.preferredVendor && (
                <p className="text-xs text-rose-500 mt-1">{errors.preferredVendor.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Required Delivery Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  {...register('requiredDeliveryDate')}
                  className={`w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                    errors.requiredDeliveryDate ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                  }`}
                />
              </div>
              {errors.requiredDeliveryDate && (
                <p className="text-xs text-rose-500 mt-1">{errors.requiredDeliveryDate.message}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Business Justification & Impact *
              </label>
              <textarea
                rows={3}
                {...register('businessJustification')}
                placeholder="Explain why this purchase is essential for your team goals, project deliverables, or business operations..."
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900 ${
                  errors.businessJustification ? 'border-rose-400' : 'border-slate-200 focus:border-brand-500'
                }`}
              />
              {errors.businessJustification && (
                <p className="text-xs text-rose-500 mt-1">{errors.businessJustification.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Supporting Document Attachment */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 border-b border-slate-100 pb-3">
            <Upload className="w-4 h-4 text-purple-600" />
            <span>Supporting Documentation & Quote (Optional)</span>
          </h2>

          <div className="border-2 border-dashed border-slate-200 hover:border-brand-400 rounded-xl p-6 text-center transition-colors">
            <input
              type="file"
              id="fileAttachment"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
              className="hidden"
            />
            <label
              htmlFor="fileAttachment"
              className="cursor-pointer flex flex-col items-center justify-center gap-2"
            >
              <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              {selectedFile ? (
                <div className="text-xs">
                  <p className="font-semibold text-slate-800">{selectedFile.name}</p>
                  <p className="text-slate-400">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <>
                  <p className="text-xs font-semibold text-slate-700">
                    Click to attach quotation, spec sheet, or invoice
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Supported: PDF, Word, Excel, PNG, JPG (Max 10MB)
                  </p>
                </>
              )}
            </label>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm hover:shadow transition-all disabled:opacity-50 flex items-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isSubmitting ? 'Submitting Requisition...' : 'Submit Purchase Request'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

