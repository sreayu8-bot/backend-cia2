import React from 'react';
import { CheckCircle2, Clock, XCircle, HelpCircle, User, AlertCircle } from 'lucide-react';
import { ApprovalAction, ApprovalStep, PurchaseRequest } from '../types';
import { formatDateTime } from '../services/api';

interface WorkflowTimelineProps {
  request: PurchaseRequest;
  steps: ApprovalStep[];
  actions: ApprovalAction[];
}

export const WorkflowTimeline: React.FC<WorkflowTimelineProps> = ({ request, steps, actions }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-6 flex items-center justify-between">
        <span>Approval Workflow Timeline</span>
        <span className="text-xs font-normal normal-case text-slate-400">
          Step {request.status === 'approved' ? steps.length : request.currentStep} of {steps.length}
        </span>
      </h3>

      {/* Step Progress Line */}
      <div className="relative mb-8 px-2">
        <div className="absolute top-4 left-6 right-6 h-0.5 bg-slate-200 -z-0" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 relative z-10">
          {/* Submission Step */}
          <div className="flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md mb-2">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-slate-800">Submitted</p>
            <p className="text-[11px] text-slate-500">Requester</p>
          </div>

          {/* Workflow Steps */}
          {steps.map((step) => {
            let status: 'completed' | 'current' | 'pending' | 'rejected' = 'pending';

            if (request.status === 'approved') {
              status = 'completed';
            } else if (request.status === 'rejected' && request.currentStep === step.stepNumber) {
              status = 'rejected';
            } else if (request.currentStep > step.stepNumber) {
              status = 'completed';
            } else if (request.currentStep === step.stepNumber) {
              status = 'current';
            }

            return (
              <div key={step.stepNumber} className="flex flex-col items-center text-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md mb-2 transition-all ${
                    status === 'completed'
                      ? 'bg-emerald-600 text-white'
                      : status === 'rejected'
                      ? 'bg-rose-600 text-white'
                      : status === 'current'
                      ? 'bg-brand-600 text-white ring-4 ring-brand-100 animate-pulse'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : status === 'rejected' ? (
                    <XCircle className="w-4 h-4" />
                  ) : status === 'current' ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <span className="text-xs font-bold">{step.stepNumber}</span>
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-800 line-clamp-1">{step.label}</p>
                <p className="text-[11px] text-slate-500 capitalize">{step.role}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Decision History Log */}
      <div className="space-y-4 pt-4 border-t border-slate-100">
        <h4 className="text-xs font-semibold text-slate-700">Audit Trail of Actions</h4>

        {actions.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No approval actions logged yet.</p>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {actions.map((act) => {
              const isApproved = act.action === 'approved';
              const isRejected = act.action === 'rejected';
              const isInfo = act.action === 'info_requested';
              const isSubmitted = act.action === 'submitted';
              const isResubmitted = act.action === 'resubmitted';

              return (
                <div key={act._id} className="relative group">
                  {/* Indicator Dot */}
                  <div
                    className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                      isApproved
                        ? 'bg-emerald-500'
                        : isRejected
                        ? 'bg-rose-500'
                        : isInfo
                        ? 'bg-purple-500'
                        : isResubmitted
                        ? 'bg-amber-500'
                        : 'bg-blue-500'
                    }`}
                  />

                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/70">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs font-semibold text-slate-800">{act.approverName}</span>
                        <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded uppercase">
                          {act.roleAtApproval}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">{formatDateTime(act.createdAt)}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-medium capitalize mb-1">
                      <span
                        className={
                          isApproved
                            ? 'text-emerald-700'
                            : isRejected
                            ? 'text-rose-700'
                            : isInfo
                            ? 'text-purple-700'
                            : 'text-blue-700'
                        }
                      >
                        Action: {act.action.replace('_', ' ')}
                      </span>
                    </div>

                    {act.comments && (
                      <p className="text-xs text-slate-600 bg-white p-2.5 rounded border border-slate-200 italic mt-1.5">
                        "{act.comments}"
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rejection / Info banners */}
      {request.status === 'rejected' && request.rejectionReason && (
        <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
          <div className="flex items-center gap-2 font-semibold text-sm mb-1">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>Rejection Reason:</span>
          </div>
          <p className="text-xs text-rose-700 leading-relaxed pl-6">{request.rejectionReason}</p>
        </div>
      )}

      {request.status === 'info_requested' && request.infoRequestedMessage && (
        <div className="mt-5 p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-800">
          <div className="flex items-center gap-2 font-semibold text-sm mb-1">
            <HelpCircle className="w-4 h-4 text-purple-600" />
            <span>Clarification Requested:</span>
          </div>
          <p className="text-xs text-purple-700 leading-relaxed pl-6">{request.infoRequestedMessage}</p>
        </div>
      )}
    </div>
  );
};

