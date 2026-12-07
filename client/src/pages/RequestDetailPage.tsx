import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  FileText,
  Building,
  User,
  Calendar,
  IndianRupee,
  Truck,
  Paperclip,
  CheckCircle,
  XCircle,
  HelpCircle,
  Clock,
  ArrowLeft,
  Edit,
  Trash2,
  RefreshCw,
  Shield,
  Download,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api, formatCurrency, formatDate, formatDateTime, API_BASE_URL } from '../services/api';
import { PurchaseRequest, ApprovalAction, ApprovalStep, AuditLog } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { WorkflowTimeline } from '../components/WorkflowTimeline';
import toast from 'react-hot-toast';

export const RequestDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [request, setRequest] = useState<PurchaseRequest | null>(null);
  const [actions, setActions] = useState<ApprovalAction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<ApprovalStep[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Decision Modal States
  const [modalType, setModalType] = useState<'approve' | 'reject' | 'info' | 'resubmit' | null>(null);
  const [modalComment, setModalComment] = useState('');
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const fetchRequest = async () => {
    try {
      setIsLoading(true);
      const res = await api.get(`/requests/${id}`);
      if (res.data.success) {
        setRequest(res.data.request);
        setActions(res.data.approvalActions || []);
        setAuditLogs(res.data.auditLogs || []);
        setWorkflowSteps(res.data.workflowSteps || []);
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load purchase request details');
      navigate('/requests');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequest();
  }, [id]);

  if (isLoading || !request) {
    return (
      <div className="py-16 text-center text-slate-400">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm">Loading purchase request...</p>
      </div>
    );
  }

  const requesterId = (request.requester as any)?._id || request.requester;
  const isOwner = String(requesterId) === String(user?.id || user?._id);
  const isApprover =
    (user?.role === 'admin' || user?.role === 'manager') &&
    (request.status === 'pending' || request.status === 'in_review');

  const canEdit =
    isOwner && (request.status === 'pending' || request.status === 'draft' || request.status === 'info_requested');
  const canCancel =
    (isOwner || user?.role === 'admin') &&
    request.status !== 'approved' &&
    request.status !== 'cancelled';
  const canResubmit =
    isOwner && (request.status === 'rejected' || request.status === 'info_requested');

  const handleDecisionSubmit = async () => {
    if (modalType === 'reject' && (!modalComment || modalComment.trim().length < 5)) {
      toast.error('A mandatory rejection reason of at least 5 characters is required.');
      return;
    }

    if (modalType === 'info' && (!modalComment || modalComment.trim().length < 5)) {
      toast.error('Please specify what additional information is required.');
      return;
    }

    try {
      setIsSubmittingAction(true);
      if (modalType === 'approve') {
        await api.post(`/requests/${request._id}/approve`, { comments: modalComment });
        toast.success('Purchase request step approved!');
      } else if (modalType === 'reject') {
        await api.post(`/requests/${request._id}/reject`, { reason: modalComment });
        toast.success('Purchase request rejected with feedback.');
      } else if (modalType === 'info') {
        await api.post(`/requests/${request._id}/request-info`, { message: modalComment });
        toast.success('Clarification requested from employee.');
      } else if (modalType === 'resubmit') {
        await api.post(`/requests/${request._id}/resubmit`, { comments: modalComment });
        toast.success('Purchase request revised and resubmitted!');
      }

      setModalType(null);
      setModalComment('');
      fetchRequest();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!window.confirm('Are you sure you want to cancel this purchase request? This action cannot be undone.')) {
      return;
    }

    try {
      await api.post(`/requests/${request._id}/cancel`, { comments: 'Cancelled by requester' });
      toast.success('Purchase request cancelled.');
      fetchRequest();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to cancel request');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/requests"
            className="p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                {request.prNumber}
              </span>
              <StatusBadge status={request.status} />
              <StatusBadge priority={request.priority} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
              {request.title}
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {canResubmit && (
            <button
              onClick={() => {
                setModalType('resubmit');
                setModalComment('Revised according to feedback and resubmitted.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Revise & Resubmit</span>
            </button>
          )}

          {canCancel && (
            <button
              onClick={handleCancelRequest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold rounded-xl transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Cancel Request</span>
            </button>
          )}

          {isApprover && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setModalType('info');
                  setModalComment('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-semibold rounded-xl transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Request Info</span>
              </button>

              <button
                onClick={() => {
                  setModalType('reject');
                  setModalComment('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-xl transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>

              <button
                onClick={() => {
                  setModalType('approve');
                  setModalComment('Approved as requisition meets business criteria.');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Authorize & Approve</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Details on Left, Workflow Timeline on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Requisition Specifications */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Requisition Overview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Item & Specification Details</span>
              <span className="text-xs font-semibold text-slate-700">
                Created: {formatDate(request.createdAt)}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-xs font-medium text-slate-600 block">Item Name</span>
                <span className="text-sm font-bold text-slate-900">{request.itemName}</span>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-600 block">Category</span>
                <span className="text-sm font-semibold text-slate-800">
                  {request.categoryName || (request.category as any)?.name || 'General Category'}
                </span>
              </div>

              <div className="sm:col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                <span className="text-xs font-medium text-slate-600 block mb-1">
                  Item Specifications & Description
                </span>
                <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {request.itemDescription}
                </p>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-600 block">Preferred Vendor</span>
                <span className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <Truck className="w-4 h-4 text-slate-400" />
                  {request.preferredVendor}
                </span>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-600 block">Target Delivery Date</span>
                <span className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  {formatDate(request.requiredDeliveryDate)}
                </span>
              </div>
            </div>

            {/* Financial Highlights */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs text-emerald-800 font-semibold uppercase tracking-wider">
                  Requisition Cost Breakdown
                </span>
                <p className="text-xs text-emerald-700 mt-0.5">
                  {request.quantity} Unit{request.quantity > 1 ? 's' : ''} &times;{' '}
                  {formatCurrency(request.unitPrice)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-emerald-800 font-semibold uppercase tracking-wider block">
                  Total Authorization
                </span>
                <span className="text-2xl font-extrabold text-emerald-900">
                  {formatCurrency(request.totalCost)}
                </span>
              </div>
            </div>

            {/* Business Justification */}
            <div>
              <span className="text-xs font-medium text-slate-600 block mb-1">
                Business Justification & Impact
              </span>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                {request.businessJustification}
              </p>
            </div>

            {/* Supporting Attachment */}
            {request.attachmentUrl && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-brand-600" />
                  <span className="text-xs font-semibold text-slate-800">
                    {request.attachmentName || 'Supporting Documentation'}
                  </span>
                  {request.attachmentSize ? (
                    <span className="text-[11px] text-slate-400">
                      ({(request.attachmentSize / 1024).toFixed(1)} KB)
                    </span>
                  ) : null}
                </div>
                <a
                  href={
                    request.attachmentUrl.startsWith('http')
                      ? request.attachmentUrl
                      : `${API_BASE_URL}${request.attachmentUrl}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download File</span>
                </a>
              </div>
            )}
          </div>

          {/* Card 2: Requester & Department Profile */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-brand-600" />
              <span>Requester & Department Context</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-600 font-medium block">Requester Name:</span>
                <span className="font-bold text-slate-900 text-sm">
                  {request.requester?.name || 'Unknown'}
                </span>
                <span className="text-slate-400 block">{request.requester?.email}</span>
                <span className="text-slate-600 block capitalize mt-0.5">
                  Role: {request.requester?.role} {request.requester?.jobTitle ? `• ${request.requester.jobTitle}` : ''}
                </span>
              </div>

              <div>
                <span className="text-slate-600 font-medium block">Charging Department:</span>
                <span className="font-bold text-slate-900 text-sm">
                  {request.departmentName || (request.department as any)?.name || 'General'}
                </span>
                {(request.department as any)?.code && (
                  <span className="text-slate-400 block">Code: {(request.department as any).code}</span>
                )}
                {(request.department as any)?.budget && (
                  <span className="text-slate-500 block mt-0.5">
                    Budget: {formatCurrency((request.department as any).budget)} • Spent:{' '}
                    {formatCurrency((request.department as any).spent || 0)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Card 3: Dedicated Audit History */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-brand-600" />
                <span>Audit Trail for this Requisition</span>
              </span>
              <span className="text-xs font-normal normal-case text-slate-400">Append-Only</span>
            </h2>

            <div className="space-y-3">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No audit events recorded for this request.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-slate-800">
                        <span className="px-2 py-0.5 bg-slate-200 rounded text-[10px] uppercase font-mono">
                          {log.actionType}
                        </span>
                        <span>{log.actorSnapshot?.name || 'System'}</span>
                        <span className="text-slate-400 font-normal">({log.actorSnapshot?.role})</span>
                      </div>
                      <p className="text-slate-600 mt-1">{log.comments || 'Audit logged'}</p>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 font-mono">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Approval Workflow Timeline */}
        <div className="space-y-6">
          <WorkflowTimeline request={request} steps={workflowSteps} actions={actions} />
        </div>
      </div>

      {/* Decision Modal */}
      {modalType && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base capitalize flex items-center gap-2">
                {modalType === 'approve' && <CheckCircle className="w-5 h-5 text-emerald-600" />}
                {modalType === 'reject' && <XCircle className="w-5 h-5 text-rose-600" />}
                {modalType === 'info' && <HelpCircle className="w-5 h-5 text-purple-600" />}
                {modalType === 'resubmit' && <RefreshCw className="w-5 h-5 text-brand-600" />}
                <span>
                  {modalType === 'approve'
                    ? 'Confirm Purchase Approval'
                    : modalType === 'reject'
                    ? 'Reject Purchase Request'
                    : modalType === 'info'
                    ? 'Request Additional Information'
                    : 'Revise & Resubmit Request'}
                </span>
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {modalType === 'approve'
                ? `You are authorizing ${request.prNumber} for ${formatCurrency(request.totalCost)}. Add any comments or billing notes below.`
                : modalType === 'reject'
                ? `Provide a clear, mandatory reason why this purchase request cannot be approved. The employee will be notified.`
                : modalType === 'info'
                ? `Specify exactly what data, quote details, or explanations are needed from the employee before proceeding.`
                : `Add notes explaining what has been modified or revised in response to previous feedback.`}
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                {modalType === 'reject'
                  ? 'Rejection Reason (Mandatory) *'
                  : modalType === 'info'
                  ? 'Clarification Details (Mandatory) *'
                  : 'Decision Comments / Notes'}
              </label>
              <textarea
                rows={4}
                value={modalComment}
                onChange={(e) => setModalComment(e.target.value)}
                placeholder={
                  modalType === 'reject'
                    ? 'Explain the policy limitation, alternative option, or budget reason...'
                    : modalType === 'info'
                    ? 'e.g. Please provide a comparison quote from another vendor...'
                    : 'Optional approval notes...'
                }
                className="w-full p-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDecisionSubmit}
                disabled={isSubmittingAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition-all disabled:opacity-50 ${
                  modalType === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : modalType === 'info'
                    ? 'bg-purple-600 hover:bg-purple-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isSubmittingAction ? 'Processing...' : 'Confirm Decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

