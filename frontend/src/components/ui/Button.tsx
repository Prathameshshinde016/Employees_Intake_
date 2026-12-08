import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.HTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'icon-only' | 'white-fill';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  isLoading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      isLoading = false,
      icon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseClasses =
      'inline-flex items-center justify-center font-medium transition-all duration-200 select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer rounded-xl active:scale-[0.98]';

    const variantClasses = {
      primary:
        'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30 hover:shadow-md hover:shadow-blue-600/35 border border-blue-400/20 hover:-translate-y-0.5 active:translate-y-0',
      secondary:
        'bg-white text-slate-800 hover:bg-slate-50 border border-slate-200/90 shadow-2xs hover:shadow-xs hover:border-slate-300 font-semibold hover:-translate-y-0.5 active:translate-y-0',
      'white-fill':
        'btn-white-fill font-semibold',
      ghost:
        'text-slate-600 hover:text-blue-600 hover:bg-blue-50/70 border border-transparent font-medium',
      destructive:
        'bg-rose-50 text-rose-700 hover:bg-rose-100 active:bg-rose-200 border border-rose-200/90 shadow-2xs font-semibold hover:-translate-y-0.5 active:translate-y-0',
      'icon-only':
        'bg-white text-slate-600 hover:text-blue-600 hover:bg-slate-50 border border-slate-200/90 shadow-2xs hover:border-slate-300',
    };

    const sizeClasses = {
      sm: variant === 'icon-only' ? 'h-8 w-8' : 'h-8 px-3 text-xs gap-1.5',
      md: variant === 'icon-only' ? 'h-9.5 w-9.5' : 'h-9.5 px-4 text-xs gap-2',
      lg: variant === 'icon-only' ? 'h-11 w-11' : 'h-11 px-5 text-sm gap-2.5',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
        ) : (
          icon && <span className="shrink-0">{icon}</span>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
