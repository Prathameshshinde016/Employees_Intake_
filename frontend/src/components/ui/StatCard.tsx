import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  variant: 'active' | 'info' | 'critical' | 'warning';
  trend?: string;
  className?: string;
}

const variantToKpi = {
  active: { card: 'kpi-card-green', icon: 'kpi-icon-green' },
  info: { card: 'kpi-card-blue', icon: 'kpi-icon-blue' },
  critical: { card: 'kpi-card-red', icon: 'kpi-icon-red' },
  warning: { card: 'kpi-card-amber', icon: 'kpi-icon-amber' },
};

const dotStyles = {
  active: 'bg-status-active',
  info: 'bg-status-info',
  critical: 'bg-status-critical',
  warning: 'bg-status-warning',
};

const dotGlow = {
  active: 'rgba(34, 197, 94, 0.8)',
  info: 'rgba(59, 130, 246, 0.8)',
  critical: 'rgba(239, 68, 68, 0.8)',
  warning: 'rgba(245, 158, 11, 0.8)',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  variant,
  trend,
  className = '',
}) => {
  const kpi = variantToKpi[variant] || variantToKpi.info;
  return (
    <div
      className={`kpi-card ${kpi.card} border border-border backdrop-blur-sm rounded-xl p-5 shadow-sm bg-card text-card-foreground flex flex-col justify-between ${className}`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {/* Animating Status Indicator Dot */}
            <div
              className={`h-2 w-2 rounded-full animate-pulse ${dotStyles[variant] || dotStyles.info}`}
              style={{ boxShadow: `0 0 8px ${dotGlow[variant] || dotGlow.info}` }}
            />
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 truncate">
              {title}
            </p>
          </div>
          <p className="text-3xl font-extrabold font-mono-data tracking-tight text-foreground">
            {value}
          </p>
          {trend && <p className="text-xs text-muted-foreground">{trend}</p>}
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 shrink-0 ${kpi.icon}`}
        >
          <Icon className="h-5.5 w-5.5" />
        </div>
      </div>
    </div>
  );
};

export default StatCard;

