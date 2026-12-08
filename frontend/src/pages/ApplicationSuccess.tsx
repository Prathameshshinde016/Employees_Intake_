import React, { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Lock,
  Copy,
  Check,
  PlusCircle,
  Briefcase,
  Sparkles,
  ShieldCheck,
  Calendar,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { publicApplicationService } from '@/services/publicApplicationService';
import { clearCandidateFormData, clearAllCandidateFormData } from '@/utils/candidateFormStore';

interface SuccessLocationState {
  reference_number?: string;
  submitted_at?: string;
  campaign_title?: string;
  parent_token?: string;
}

export const ApplicationSuccess: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as SuccessLocationState) || {};

  const [copiedRef, setCopiedRef] = useState(false);

  // Fetch submitted application details from backend MySQL
  const { data: application, isLoading, isError } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
  });

  const referenceNumber =
    application?.reference_number ||
    navState.reference_number ||
    'APP-XXXXXXXX';

  const submittedAtRaw =
    application?.submitted_at ||
    navState.submitted_at;

  const campaignTitle =
    application?.campaign_title ||
    navState.campaign_title;

  const parentToken =
    application?.parent_token ||
    navState.parent_token;

  const handleCopyReference = (refText: string) => {
    if (!refText || refText === 'APP-XXXXXXXX') return;
    navigator.clipboard.writeText(refText);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2500);
  };

  const handleStartAnother = () => {
    // 1. Clear all temporary client form storage
    if (token) {
      clearCandidateFormData(token);
    }
    clearAllCandidateFormData();

    // 2. Start completely fresh candidate registration
    // If a multi-use parent drive token exists, navigate to it for the next candidate
    if (parentToken && parentToken !== token) {
      navigate(`/apply/${parentToken}`);
    } else {
      // Navigate to candidate intake campaign selector
      navigate('/apply');
    }
  };

  const formatSubmittedAt = (isoString?: string | null) => {
    if (!isoString) return null;
    try {
      const dt = new Date(isoString);
      return dt.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoString;
    }
  };

  const formattedDate = formatSubmittedAt(submittedAtRaw);

  if (isLoading && !navState.reference_number) {
    return (
      <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-slate-600 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          <span className="text-sm font-medium">Loading application confirmation...</span>
        </div>
      </div>
    );
  }

  if (isError && !navState.reference_number && !application) {
    return (
      <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-6 rounded-2xl shadow-sm border border-rose-200 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Application Confirmation</h2>
          <p className="text-xs text-slate-600">
            Your application was processed. Please retain your reference details or start a new application below.
          </p>
          <div className="pt-2">
            <button
              onClick={handleStartAnother}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Submit Another Candidate Application</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[88vh] bg-gradient-to-b from-slate-50 via-emerald-50/20 to-slate-50 py-10 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-xl mx-auto space-y-6">

        {/* ============================================================== */}
        {/* MAIN SUCCESS CARD                                              */}
        {/* ============================================================== */}
        <div className="rounded-3xl border border-emerald-100/80 bg-white p-6 sm:p-10 shadow-xl shadow-emerald-500/5 ring-1 ring-emerald-500/10 text-center space-y-6">

          {/* Top Branding Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 shadow-2xs">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              Employee Intake Portal
            </span>
            {campaignTitle && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-3 py-1 text-[11px] font-semibold text-blue-800 shadow-2xs">
                <Briefcase className="h-3 w-3 text-blue-600" />
                {campaignTitle}
              </span>
            )}
          </div>

          {/* Large Green Checkmark Icon */}
          <div className="relative mx-auto flex items-center justify-center">
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl bg-gradient-to-tr from-emerald-500 via-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-2xl shadow-emerald-600/30 ring-8 ring-emerald-50 transform transition-transform hover:scale-105 duration-300">
              <CheckCircle2 className="h-10 w-10 sm:h-12 sm:w-12 text-white stroke-[2.5]" />
            </div>
          </div>

          {/* Heading & Primary Message */}
          <div className="space-y-2 pt-1">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              Application Submitted Successfully!
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium max-w-md mx-auto">
              Your application has been received successfully. Thank you for completing the registration process.
            </p>
          </div>

          {/* Official Reference Number Card */}
          <div className="rounded-2xl border-2 border-emerald-200/90 bg-emerald-50/50 p-4 sm:p-5 text-center space-y-2 shadow-xs">
            <div className="text-[10px] sm:text-[11px] uppercase font-bold tracking-widest text-emerald-800">
              Official Reference Number
            </div>
            <div className="flex items-center justify-center gap-2.5">
              <span
                id="application-reference-number"
                className="font-mono text-lg sm:text-2xl font-black text-emerald-950 tracking-wider select-all"
              >
                {referenceNumber}
              </span>
              {referenceNumber !== 'APP-XXXXXXXX' && (
                <button
                  type="button"
                  onClick={() => handleCopyReference(referenceNumber)}
                  title="Copy reference number"
                  className="rounded-xl border border-emerald-300 bg-white p-2 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 transition-all shadow-2xs cursor-pointer active:scale-95"
                >
                  {copiedRef ? (
                    <Check className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>

            {copiedRef && (
              <span className="inline-block text-[11px] font-bold text-emerald-700 animate-fade-in">
                ✓ Copied to clipboard!
              </span>
            )}

            {formattedDate && (
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-800/80 font-medium pt-1">
                <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                <span>Submitted on: {formattedDate}</span>
              </div>
            )}
          </div>

          {/* Secondary Message: Read-Only Mode Notice */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 px-4 py-3.5 text-xs text-slate-600 flex items-center justify-center gap-2.5 text-left sm:text-center">
            <Lock className="h-4 w-4 text-slate-500 shrink-0" />
            <span className="font-medium text-slate-700">
              Your application is now in read-only mode. You cannot edit the submitted details.
            </span>
          </div>

          {/* Security & Official Onboarding Seal */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium pt-2 border-t border-slate-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Secure 256-bit encrypted candidate record</span>
          </div>
        </div>

        {/* ============================================================== */}
        {/* START A NEW APPLICATION ACTION BUTTON                          */}
        {/* ============================================================== */}
        <div className="text-center pt-2">
          <button
            type="button"
            id="submit-another-candidate-btn"
            onClick={handleStartAnother}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 active:scale-[0.98] text-white px-8 py-4 text-sm font-black shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/35 transition-all cursor-pointer"
          >
            <PlusCircle className="h-5 w-5" />
            <span>Submit Another Candidate Application</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default ApplicationSuccess;
