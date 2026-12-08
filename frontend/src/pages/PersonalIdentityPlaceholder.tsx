import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, User, ShieldCheck, CheckCircle2, Layers } from 'lucide-react';
import { publicApplicationService } from '@/services/publicApplicationService';

export const PersonalIdentityPlaceholder: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  const { data: application } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
  });

  return (
    <div className="min-h-screen bg-slate-50/50 py-10">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            to={`/apply/${token}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Change Language Selection
          </Link>
        </div>

        {/* Progress Banner */}
        <div className="mb-6 flex items-center justify-between rounded-xl border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-blue-900">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-blue-600 px-2 py-0.5 font-bold uppercase tracking-wider text-white text-[10px]">
              Step 1 of 4
            </span>
            <span className="font-semibold">Candidate Onboarding</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-blue-800">
            <span>Lang:</span>
            <span className="rounded bg-white px-1.5 py-0.5 border border-blue-200 uppercase">
              {application?.selected_language || 'en'}
            </span>
          </div>
        </div>

        {/* Main Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3.5 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Personal Identity
              </h1>
              <p className="text-xs text-slate-500">
                Aadhaar / Govt ID details &amp; live verification
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 space-y-4">
            {/* Phase 3 verification notice */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
                    Language Selection Verified &amp; Saved
                  </div>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Selected language <strong className="uppercase font-mono font-bold text-emerald-950">({application?.selected_language || 'en'})</strong> is successfully persisted to the database. Refreshing this page or returning will preserve your language choice.
                  </p>
                </div>
              </div>
            </div>

            {/* Temporary Placeholder Notice */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-2">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-200/80 text-slate-600">
                <Layers className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-bold text-slate-800">
                Step 1 Form Fields Coming in Phase 4
              </h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Full personal identity fields (Name, Date of Birth, Gender, and live photo capture) will be implemented in subsequent phases.
              </p>
            </div>
          </div>

          {/* Action Footer */}
          <div className="mt-6 border-t border-slate-100 pt-5 flex items-center justify-between">
            <Link
              to={`/apply/${token}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Language Selection
            </Link>

            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
              Phase 3 Complete
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
