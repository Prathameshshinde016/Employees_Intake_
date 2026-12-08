import React from 'react';
import { Lock, Shield } from 'lucide-react';

export const PrivacyCard: React.FC = () => {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 p-4 text-slate-700">
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-slate-700">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <span>Data Privacy Protected</span>
            <Shield className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your information is securely handled and used strictly for employee intake verification.
          </p>
        </div>
      </div>
    </div>
  );
};
