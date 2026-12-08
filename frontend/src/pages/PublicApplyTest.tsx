import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, AlertTriangle, ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import { publicApplicationService } from '@/services/publicApplicationService';

export const PublicApplyTest: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  const {
    data: application,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
    retry: false,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Back to Home Link */}
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Overview
        </Link>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50/75 px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Candidate Application Initialization
                </h2>
                <p className="text-xs text-slate-500">
                  Phase 2 Technical Verification Page
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-200 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
              /apply/:token
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mb-3" />
              <p className="text-sm font-medium">Validating application token...</p>
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-rose-900">
                    Application Link Invalid or Expired
                  </h3>
                  <p className="mt-1 text-sm text-rose-700">
                    {/* Display server error message if available */}
                    {(error as any)?.response?.data?.detail ||
                      'The specified application link could not be verified or is no longer accessible.'}
                  </p>
                  <div className="mt-4 rounded-lg bg-white/80 p-3 font-mono text-xs text-rose-800 border border-rose-200">
                    Token provided: {token || 'None'}
                  </div>
                </div>
              </div>
            </div>
          ) : application ? (
            <div>
              {/* Status Banner */}
              <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-semibold text-emerald-900">
                    Token Valid &amp; Application Session Initialized
                  </div>
                  <div className="text-xs text-emerald-700">
                    The public endpoint successfully validated the token and loaded the candidate application state.
                  </div>
                </div>
              </div>

              {/* Application Details Table */}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between px-4 py-3 sm:px-6">
                  <span className="text-xs font-medium text-slate-500">Public Token</span>
                  <span className="font-mono text-xs font-bold text-slate-900 break-all">{application.token}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 sm:px-6">
                  <span className="text-xs font-medium text-slate-500">Application Status</span>
                  <span className="inline-flex items-center rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 uppercase">
                    {application.status}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 sm:px-6">
                  <span className="text-xs font-medium text-slate-500">Current Step</span>
                  <span className="text-xs font-bold text-slate-900">Step {application.current_step}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 sm:px-6">
                  <span className="text-xs font-medium text-slate-500">Selected Language</span>
                  <span className="text-xs font-mono font-bold text-slate-900 uppercase">
                    {application.selected_language}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 sm:px-6">
                  <span className="text-xs font-medium text-slate-500">Expiration</span>
                  <span className="text-xs font-medium text-slate-600">
                    {application.expires_at ? new Date(application.expires_at).toLocaleString() : 'No Expiration (Active)'}
                  </span>
                </div>
              </div>

              {/* Phase 2 Placeholder Notice */}
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Phase 2 Verification Complete
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Multi-step candidate form (Steps 1–4) and language selector UI will be implemented in subsequent phases.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
