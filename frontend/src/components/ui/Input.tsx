import React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', error = false, disabled, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        disabled={disabled}
        className={cn(
          'flex h-10 w-full rounded-xl border bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 transition-all shadow-2xs',
          'placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/20',
          'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
          error
            ? 'border-rose-300 focus-visible:border-rose-500 focus-visible:ring-rose-500/20'
            : 'border-slate-300 hover:border-slate-400 focus-visible:border-blue-600',
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
