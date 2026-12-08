import React from 'react';
import { cn } from '@/lib/utils';

export type MetricVariant =
  | 'blue'
  | 'green'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'red'
  | 'purple'
  | 'slate'
  | 'default';

export interface MetricCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  subtext?: string;
  badge?: React.ReactNode;
  variant?: MetricVariant;
}

const resolveCardClass = (variant?: MetricVariant, label?: string): { card: string; icon: string } => {
  const v = (variant || '').toLowerCase();
  const l = (label || '').toLowerCase();

  // Explicit variant
  if (v === 'green' || v === 'emerald') {
    return { card: 'kpi-card-green', icon: 'kpi-icon-green' };
  }
  if (v === 'amber' || v === 'yellow' || v === 'orange') {
    return { card: 'kpi-card-amber', icon: 'kpi-icon-amber' };
  }
  if (v === 'red' || v === 'rose') {
    return { card: 'kpi-card-red', icon: 'kpi-icon-red' };
  }
  if (v === 'purple' || v === 'indigo') {
    return { card: 'kpi-card-purple', icon: 'kpi-icon-purple' };
  }
  if (v === 'blue' || v === 'sky') {
    return { card: 'kpi-card-blue', icon: 'kpi-icon-blue' };
  }

  // Automatic semantic detection from label if variant is not specified
  if (
    l.includes('completed') ||
    l.includes('verified') ||
    l.includes('submitted') ||
    l.includes('ready') ||
    l.includes('active')
  ) {
    return { card: 'kpi-card-green', icon: 'kpi-icon-green' };
  }
  if (
    l.includes('draft') ||
    l.includes('pending') ||
    l.includes('in-progress') ||
    l.includes('warning')
  ) {
    return { card: 'kpi-card-amber', icon: 'kpi-icon-amber' };
  }
  if (
    l.includes('failed') ||
    l.includes('missing') ||
    l.includes('danger') ||
    l.includes('drop')
  ) {
    return { card: 'kpi-card-red', icon: 'kpi-icon-red' };
  }
  if (
    l.includes('ratio') ||
    l.includes('rate') ||
    l.includes('conversion') ||
    l.includes('percent')
  ) {
    return { card: 'kpi-card-purple', icon: 'kpi-icon-purple' };
  }

  // Default to signature Area Manager blue card
  return { card: 'kpi-card-blue', icon: 'kpi-icon-blue' };
};

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  icon,
  subtext,
  badge,
  variant,
  className,
  ...props
}) => {
  const styles = resolveCardClass(variant, label);

  const isGreen = styles.card.includes('green') || styles.card.includes('emerald');
  const isAmber = styles.card.includes('amber');
  const isRed = styles.card.includes('red') || styles.card.includes('rose');
  const dotClass = isGreen
    ? 'bg-status-active'
    : isAmber
    ? 'bg-status-warning'
    : isRed
    ? 'bg-status-critical'
    : 'bg-status-info';
  const dotShadow = isGreen
    ? 'rgba(34, 197, 94, 0.8)'
    : isAmber
    ? 'rgba(245, 158, 11, 0.8)'
    : isRed
    ? 'rgba(239, 68, 68, 0.8)'
    : 'rgba(59, 130, 246, 0.8)';

  return (
    <div
      className={cn(
        'kpi-card border border-border backdrop-blur-sm rounded-xl p-5 sm:p-6 shadow-sm bg-card text-card-foreground flex flex-col justify-between transition-all duration-200',
        styles.card,
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={cn('h-2 w-2 rounded-full animate-pulse shrink-0', dotClass)}
            style={{ boxShadow: `0 0 8px ${dotShadow}` }}
          />
          <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground/80 tracking-wider uppercase truncate">
            {label}
          </span>
        </div>
        {icon && (
          <div
            className={cn(
              'h-10 w-10 sm:h-11 sm:w-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300',
              styles.icon
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <div className="text-2xl sm:text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
          {value}
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      {subtext && (
        <div className="mt-2 text-xs text-muted-foreground truncate flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30 shrink-0" />
          <span>{subtext}</span>
        </div>
      )}
    </div>
  );
};
