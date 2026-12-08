import React from 'react';
import { cn } from '@/lib/utils';

export type StatusType = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: string;
  type?: StatusType;
  label?: string;
  dot?: boolean;
}

const resolveStatusType = (status?: string): { type: StatusType; label: string } => {
  const s = (status || '').toLowerCase().trim();

  // Success: Submitted, Verified, Ready, Completed
  if (['submitted', 'verified', 'ready', 'success', 'completed'].includes(s)) {
    return {
      type: 'success',
      label: s.charAt(0).toUpperCase() + s.slice(1),
    };
  }

  // Info: Active, Live, Online, Multi-use
  if (['active', 'live', 'online', 'info', 'multi-use'].includes(s)) {
    return {
      type: 'info',
      label: s === 'multi-use' ? 'Multi-Use' : s.charAt(0).toUpperCase() + s.slice(1),
    };
  }

  // Warning: Draft, Pending, In Progress
  if (['draft', 'pending', 'in_progress', 'warning'].includes(s)) {
    return {
      type: 'warning',
      label: s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1),
    };
  }

  // Danger: Failed, Expired, Review Required, Inactive
  if (['failed', 'expired', 'review required', 'review_required', 'danger', 'error', 'inactive'].includes(s)) {
    return {
      type: 'danger',
      label: s === 'review_required' ? 'Review Required' : s.charAt(0).toUpperCase() + s.slice(1),
    };
  }

  // Neutral: Unknown, Not Indicated, Used, etc.
  return {
    type: 'neutral',
    label: status ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown',
  };
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  type,
  label,
  dot = true,
  className,
  children,
  ...props
}) => {
  const resolved = resolveStatusType(status);
  const finalType = type || resolved.type;
  const finalLabel = label || children || resolved.label;

  const typeStyles = {
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 font-semibold shadow-2xs',
    info: 'bg-indigo-50 text-indigo-700 border-indigo-200/90 font-semibold shadow-2xs',
    warning: 'bg-amber-50 text-amber-800 border-amber-200/90 font-semibold shadow-2xs',
    danger: 'bg-rose-50 text-rose-800 border-rose-200/90 font-semibold shadow-2xs',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200/90 font-semibold shadow-2xs',
  };

  const dotStyles = {
    success: 'bg-emerald-500',
    info: 'bg-indigo-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    neutral: 'bg-slate-400',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 h-[24px] px-2.5 rounded-full text-[11px] font-semibold border select-none shrink-0 transition-colors',
        typeStyles[finalType],
        className
      )}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span className={cn('h-1.5 w-1.5 rounded-full', dotStyles[finalType])} />
        </span>
      )}
      <span className="truncate">{finalLabel}</span>
    </span>
  );
};
