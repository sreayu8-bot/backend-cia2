import React, { useState, useEffect } from 'react';
import { ShieldAlert, Search, Filter, Calendar, ChevronLeft, ChevronRight, User, Eye } from 'lucide-react';
import { api, formatDateTime } from '../../services/api';
import { AuditLog } from '../../types';
import toast from 'react-hot-toast';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchPr, setSearchPr] = useState('');
  const [actionTypeFilter, setActionTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Inspector modal
  const [inspectingLog, setInspectingLog] = useState<AuditLog | null>(null);

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const params: any = { page, limit: 15 };
      if (searchPr) params.prNumber = searchPr;
      if (actionTypeFilter !== 'all') params.actionType = actionTypeFilter;

      const res = await api.get('/admin/audit-logs', { params });
      if (res.data.success) {
        setLogs(res.data.logs || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.totalCount || 0);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load audit logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [searchPr, actionTypeFilter, page]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-brand-600" />
          <span>Immutable Audit Trail & Compliance Log</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Tamper-evident, append-only chronological history of every purchase authorization, edit, and state change
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchPr}
            onChange={(e) => {
              setSearchPr(e.target.value);
              setPage(1);
            }}
            placeholder="Search by PR Number (e.g. PR-2026-0001)..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500">Action:</span>
          <select
            value={actionTypeFilter}
            onChange={(e) => {
              setActionTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-slate-900"
          >
            <option value="all">All Action Types</option>
            <option value="REQUEST_CREATED">REQUEST_CREATED</option>
            <option value="REQUEST_EDITED">REQUEST_EDITED</option>
            <option value="REQUEST_SUBMITTED">REQUEST_SUBMITTED</option>
            <option value="REQUEST_APPROVED">REQUEST_APPROVED</option>
            <option value="REQUEST_REJECTED">REQUEST_REJECTED</option>
            <option value="REQUEST_INFO_REQUESTED">REQUEST_INFO_REQUESTED</option>
            <option value="REQUEST_RESUBMITTED">REQUEST_RESUBMITTED</option>
            <option value="REQUEST_CANCELLED">REQUEST_CANCELLED</option>
            <option value="USER_ROLE_CHANGED">USER_ROLE_CHANGED</option>
            <option value="WORKFLOW_CONFIG_MODIFIED">WORKFLOW_CONFIG_MODIFIED</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4">Action Type</th>
                <th className="py-3.5 px-4">Actor</th>
                <th className="py-3.5 px-4">Target Requisition</th>
                <th className="py-3.5 px-4">Details & Comments</th>
                <th className="py-3.5 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading audit records...</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No audit records match the current filter criteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isApproved = log.actionType.includes('APPROVED');
                  const isRejected = log.actionType.includes('REJECTED');
                  const isCreated = log.actionType.includes('CREATED');
                  const isEdited = log.actionType.includes('EDITED') || log.actionType.includes('MODIFIED');

                  return (
                    <tr key={log._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 text-slate-500 font-mono whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                            isApproved
                              ? 'bg-emerald-50 text-emerald-700'
                              : isRejected
                              ? 'bg-rose-50 text-rose-700'
                              : isCreated
                              ? 'bg-blue-50 text-blue-700'
                              : isEdited
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {log.actionType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{log.actorSnapshot?.name || 'System'}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 capitalize">
                          {log.actorSnapshot?.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-brand-700 whitespace-nowrap">
                        {log.prNumber || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-sm truncate">
                        {log.comments || 'Audit event logged'}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setInspectingLog(log)}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                          title="Inspect Payload"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing <span className="font-semibold text-slate-800">{logs.length}</span> of{' '}
            <span className="font-semibold text-slate-800">{totalCount}</span> total audit records
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 font-semibold text-slate-800">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inspector Modal */}
      {inspectingLog && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded uppercase">
                  {inspectingLog.actionType}
                </span>
                <h3 className="font-bold text-slate-900 text-base mt-1">Audit Record Inspector</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {formatDateTime(inspectingLog.createdAt)}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                <span className="font-semibold text-slate-700 block mb-0.5">Actor Details:</span>
                <p className="text-slate-800">
                  {inspectingLog.actorSnapshot?.name} ({inspectingLog.actorSnapshot?.email})
                </p>
                <p className="text-slate-500 capitalize">Role: {inspectingLog.actorSnapshot?.role}</p>
                {inspectingLog.ipAddress && (
                  <p className="text-slate-400 text-[11px] mt-1 font-mono">IP: {inspectingLog.ipAddress}</p>
                )}
              </div>

              <div>
                <span className="font-semibold text-slate-700 block mb-1">Audit Action Comments:</span>
                <p className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
                  {inspectingLog.comments || 'No comment added'}
                </p>
              </div>

              {inspectingLog.previousValue && (
                <div>
                  <span className="font-semibold text-rose-700 block mb-1">Previous State Value:</span>
                  <pre className="p-2.5 rounded-xl bg-rose-50/50 border border-rose-200 text-rose-900 font-mono text-[11px] overflow-x-auto">
                    {JSON.stringify(inspectingLog.previousValue, null, 2)}
                  </pre>
                </div>
              )}

              {inspectingLog.newValue && (
                <div>
                  <span className="font-semibold text-emerald-700 block mb-1">New Modified State:</span>
                  <pre className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200 text-emerald-900 font-mono text-[11px] overflow-x-auto">
                    {JSON.stringify(inspectingLog.newValue, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setInspectingLog(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

