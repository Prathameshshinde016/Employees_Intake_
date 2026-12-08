import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, error = false, disabled, ...props }, ref) => {
    return (
      <div className="relative inline-flex w-full items-center">
        <select
          ref={ref}
          disabled={disabled}
          className={cn(
            'flex h-9 w-full appearance-none rounded-lg border bg-white pl-3 pr-8 py-1.5 text-xs text-slate-900 transition-all cursor-pointer shadow-2xs',
            'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/20',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
            error
              ? 'border-rose-300 focus-visible:border-rose-500 focus-visible:ring-rose-500/20'
              : 'border-slate-300 hover:border-slate-400 focus-visible:border-blue-600',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
      </div>
    );
  }
);

Select.displayName = 'Select';
