import React from 'react';
import { cn } from '@/lib/utils';

export interface DividerProps extends React.HTMLAttributes<HTMLHRElement> {
  label?: string;
}

export const Divider: React.FC<DividerProps> = ({ label, className, ...props }) => {
  if (label) {
    return (
      <div className={cn('flex items-center my-4', className)}>
        <div className="flex-grow border-t border-slate-200" />
        <span className="shrink-0 px-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
          {label}
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>
    );
  }

  return <hr className={cn('border-t border-slate-200 my-4', className)} {...props} />;
};
