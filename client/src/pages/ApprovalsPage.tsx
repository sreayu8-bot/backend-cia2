import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  CheckCircle,
  XCircle,
  HelpCircle,
  Search,
  Eye,
  Building,
  User,
} from 'lucide-react';
import { api, formatCurrency, formatDate } from '../services/api';
import { PurchaseRequest } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import toast from 'react-hot-toast';

export const ApprovalsPage: React.FC = () => {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'pending' | 'all'>('pending');
  const [search, setSearch] = useState('');

  // Quick Decision Modal
  const [activeRequest, setActiveRequest] = useState<PurchaseRequest | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'info' | null>(null);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchApprovals = async () => {
    try {
      setIsLoading(true);
      const params: any = { limit: 50 };
      if (filterTab === 'pending') {
        params.status = 'pending';
      }
      if (search) {
        params.search = search;
      }
      const res = await api.get('/requests', { params });
      if (res.data.success) {
        setRequests(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load approvals queue');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [filterTab, search]);

  const handleDecisionSubmit = async () => {
    if (!activeRequest || !actionType) return;

    if (actionType === 'reject' && (!comment || comment.trim().length < 5)) {
      toast.error('Mandatory rejection reason of at least 5 characters is required.');
      return;
    }
    if (actionType === 'info' && (!comment || comment.trim().length < 5)) {
      toast.error('Please specify what details are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      if (actionType === 'approve') {
        await api.post(`/requests/${activeRequest._id}/approve`, { comments: comment });
        toast.success(`Request ${activeRequest.prNumber} approved!`);
      } else if (actionType === 'reject') {
        await api.post(`/requests/${activeRequest._id}/reject`, { reason: comment });
        toast.success(`Request ${activeRequest.prNumber} rejected.`);
      } else if (actionType === 'info') {
        await api.post(`/requests/${activeRequest._id}/request-info`, { message: comment });
        toast.success(`Clarification requested for ${activeRequest.prNumber}.`);
      }

      setActiveRequest(null);
      setActionType(null);
      setComment('');
      fetchApprovals();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Decision submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending' || r.status === 'in_review').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-brand-600" />
            <span>Approval Queue & Decisions</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Authorize, reject, or request clarification on requisitions assigned to you
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          <button
            onClick={() => setFilterTab('pending')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              filterTab === 'pending'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Needs Review</span>
            {pendingCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                filterTab === 'pending' ? 'bg-brand-700 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFilterTab('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filterTab === 'all'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Requisitions
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter approvals by ID, title, item, or vendor..."
          className="w-full text-xs sm:text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
        />
      </div>

      {/* Queue Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Request ID</th>
                <th className="py-3.5 px-4">Title & Item</th>
                <th className="py-3.5 px-4">Department & Requester</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status & Step</th>
                <th className="py-3.5 px-4">Submission Date</th>
                <th className="py-3.5 px-4 text-right">Quick Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading approval queue...</span>
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No purchase requests currently in this approval view.
                  </td>
                </tr>
              ) : (
                requests.map((r: any) => {
                  const isPending = r.status === 'pending' || r.status === 'in_review';

                  return (
                    <tr key={r._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-brand-700 whitespace-nowrap">
                        {r.prNumber}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          to={`/requests/${r._id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 truncate block"
                        >
                          {r.title}
                        </Link>
                        <p className="text-[11px] text-slate-400 truncate">{r.itemName}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800 flex items-center gap-1">
                          <Building className="w-3 h-3 text-slate-400" />
                          <span>{r.departmentName || r.department?.name || 'General'}</span>
                        </p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>{r.requester?.name || 'Requester'}</span>
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrency(r.totalCost)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={r.status} size="sm" />
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">
                          Step {r.currentStep} of {r.totalSteps}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(r.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isPending ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setActiveRequest(r);
                                setActionType('approve');
                                setComment('Approved as requisition meets business criteria.');
                              }}
                              title="Quick Approve"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveRequest(r);
                                setActionType('reject');
                                setComment('');
                              }}
                              title="Reject with Reason"
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveRequest(r);
                                setActionType('info');
                                setComment('');
                              }}
                              title="Request Information"
                              className="p-1.5 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors"
                            >
                              <HelpCircle className="w-4 h-4" />
                            </button>
                            <Link
                              to={`/requests/${r._id}`}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                              title="Inspect Full Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                          </div>
                        ) : (
                          <Link
                            to={`/requests/${r._id}`}
                            className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg inline-block"
                          >
                            Details
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Decision Modal */}
      {activeRequest && actionType && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base capitalize flex items-center gap-2">
              {actionType === 'approve' && <CheckCircle className="w-5 h-5 text-emerald-600" />}
              {actionType === 'reject' && <XCircle className="w-5 h-5 text-rose-600" />}
              {actionType === 'info' && <HelpCircle className="w-5 h-5 text-purple-600" />}
              <span>
                {actionType === 'approve'
                  ? `Approve ${activeRequest.prNumber}`
                  : actionType === 'reject'
                  ? `Reject ${activeRequest.prNumber}`
                  : `Request Info for ${activeRequest.prNumber}`}
              </span>
            </h3>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
              <p className="font-semibold text-slate-900">{activeRequest.title}</p>
              <p className="text-slate-600 mt-0.5">
                Total: <span className="font-bold text-slate-900">{formatCurrency(activeRequest.totalCost)}</span> •
                Requester: {activeRequest.requester?.name}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                {actionType === 'reject'
                  ? 'Mandatory Rejection Reason *'
                  : actionType === 'info'
                  ? 'Mandatory Clarification Details *'
                  : 'Approval Comments (Optional)'}
              </label>
              <textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  actionType === 'reject'
                    ? 'State reasons, policy caps, or suggested modifications...'
                    : actionType === 'info'
                    ? 'State required quotes, vendor justifications, or timelines...'
                    : 'Add notes...'
                }
                className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveRequest(null);
                  setActionType(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDecisionSubmit}
                disabled={isSubmitting}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-sm disabled:opacity-50 ${
                  actionType === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : actionType === 'info'
                    ? 'bg-purple-600 hover:bg-purple-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isSubmitting ? 'Recording...' : 'Submit Decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

