import React from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
}

export const SkeletonBlock: React.FC<SkeletonProps> = ({
  className,
  style,
  width,
  height,
  ...props
}) => {
  return (
    <div
      className={cn('animate-pulse rounded bg-slate-200/70', className)}
      style={{
        width,
        height,
        ...style,
      }}
      {...props}
    />
  );
};

export const SkeletonRow: React.FC<{ columns?: number; className?: string }> = ({
  columns = 5,
  className,
}) => {
  return (
    <div className={cn('flex items-center space-x-4 py-3 px-4 border-b border-slate-100', className)}>
      {Array.from({ length: columns }).map((_, i) => (
        <SkeletonBlock key={i} className="h-4 flex-1" />
      ))}
    </div>
  );
};

export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={cn('rounded-lg border border-slate-200 bg-white p-4 space-y-3', className)}>
      <SkeletonBlock className="h-3 w-1/3" />
      <SkeletonBlock className="h-7 w-1/2" />
      <SkeletonBlock className="h-3 w-2/3" />
    </div>
  );
};
