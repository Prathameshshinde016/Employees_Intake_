import React from 'react';
import { ShieldCheck, Clock } from 'lucide-react';

export const TrustPill: React.FC = () => {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-blue-50/70 px-3.5 py-1.5 text-xs font-medium text-blue-900 shadow-sm backdrop-blur-sm">
      <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
      <span className="flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5 text-blue-500 shrink-0" aria-hidden="true" />
        <span>Takes only 2 minutes</span>
        <span className="text-blue-300 font-bold">&bull;</span>
        <span>No account required</span>
      </span>
    </div>
  );
};
