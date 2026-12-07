import React from 'react';
import { RequestStatus, RequestPriority } from '../types';

interface StatusBadgeProps {
  status?: RequestStatus;
  priority?: RequestPriority;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, priority, size = 'md' }) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5',
  }[size];

  if (priority) {
    const priorityConfig: Record<RequestPriority, { label: string; bg: string; text: string; dot: string }> = {
      low: {
        label: 'Low Priority',
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        dot: 'bg-slate-400',
      },
      medium: {
        label: 'Medium Priority',
        bg: 'bg-blue-50',
        text: 'text-blue-700',
        dot: 'bg-blue-500',
      },
      high: {
        label: 'High Priority',
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        dot: 'bg-amber-500',
      },
      urgent: {
        label: 'Urgent Priority',
        bg: 'bg-rose-50',
        text: 'text-rose-700',
        dot: 'bg-rose-500',
      },
    };

    const cfg = priorityConfig[priority] || priorityConfig.medium;

    return (
      <span className={`inline-flex items-center font-medium rounded-full ${cfg.bg} ${cfg.text} ${sizeClasses}`}>
        <span className={`w-1.5 h-1.5 mr-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </span>
    );
  }

  if (status) {
    const statusConfig: Record<RequestStatus, { label: string; bg: string; text: string; dot: string }> = {
      draft: {
        label: 'Draft',
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        dot: 'bg-slate-400',
      },
      pending: {
        label: 'Pending Approval',
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        dot: 'bg-amber-500',
      },
      in_review: {
        label: 'In Executive Review',
        bg: 'bg-blue-50',
        text: 'text-blue-700',
        dot: 'bg-blue-500',
      },
      approved: {
        label: 'Approved',
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        dot: 'bg-emerald-500',
      },
      rejected: {
        label: 'Rejected',
        bg: 'bg-rose-50',
        text: 'text-rose-700',
        dot: 'bg-rose-500',
      },
      info_requested: {
        label: 'Info Requested',
        bg: 'bg-purple-50',
        text: 'text-purple-700',
        dot: 'bg-purple-500',
      },
      cancelled: {
        label: 'Cancelled',
        bg: 'bg-gray-100',
        text: 'text-gray-600',
        dot: 'bg-gray-400',
      },
    };

    const cfg = statusConfig[status] || statusConfig.pending;

    return (
      <span className={`inline-flex items-center font-medium rounded-full ${cfg.bg} ${cfg.text} ${sizeClasses}`}>
        <span className={`w-1.5 h-1.5 mr-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </span>
    );
  }

  return null;
};

