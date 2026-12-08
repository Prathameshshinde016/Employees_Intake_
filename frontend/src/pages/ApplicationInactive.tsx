import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Ban, QrCode, ArrowRight, ShieldAlert, Sparkles, Building2, HelpCircle } from 'lucide-react';

interface ApplicationInactiveProps {
  token?: string;
  campaignTitle?: string | null;
  message?: string | null;
}

export const ApplicationInactive: React.FC<ApplicationInactiveProps> = ({
  token: propToken,
  campaignTitle,
  message,
}) => {
  const { token: urlToken } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const activeToken = propToken || urlToken;

  return (
    <div className="min-h-[85vh] bg-gradient-to-b from-slate-50 via-white to-slate-100 flex flex-col items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-lg mx-auto">
        {/* Main Card */}
        <div className="relative rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-xl shadow-slate-200/50 backdrop-blur-sm text-center overflow-hidden">
          {/* Subtle Top Decorative Gradient Bar */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-600" />

          {/* Brand Subtitle Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 tracking-wide uppercase mb-6">
            <Building2 className="h-3 w-3 text-slate-500" />
            <span>Employee Intake Portal</span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-700 font-bold">Drive Inactive</span>
          </div>

          {/* Prominent Clear Inactive Icon with Soft Amber Glow */}
          <div className="relative mx-auto mb-6 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center">
            {/* Soft Ambient Ring */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500/20 via-rose-500/15 to-amber-400/20 blur-md animate-pulse" />
            {/* Outer Circle */}
            <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-b from-amber-50 via-rose-50 to-amber-100 shadow-inner">
              <div className="relative">
                <Ban className="h-10 w-10 sm:h-12 sm:w-12 text-amber-600 stroke-[2.25]" />
                <QrCode className="absolute -bottom-1 -right-1 h-5 w-5 sm:h-6 sm:w-6 text-slate-600 bg-white rounded-full p-0.5 border border-amber-300 shadow-xs" />
              </div>
            </div>
          </div>

          {/* Primary Heading */}
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-heading">
            Application Link Inactive
          </h1>

          {/* Exact Required Message */}
          <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
            Application Link Inactive. You cannot apply to this drive.
          </p>
          {message && !message.toLowerCase().includes('inactive') && (
            <p className="mt-1.5 text-xs text-slate-500">{message}</p>
          )}

          {/* Campaign or Token Context Pill */}
          {activeToken && (
            <div className="mt-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50/80 border border-amber-200/90 text-xs text-amber-900 font-medium max-w-full truncate">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span className="truncate">
                {campaignTitle ? (
                  <>
                    Campaign: <strong className="font-semibold text-amber-950">{campaignTitle}</strong>
                  </>
                ) : (
                  <>
                    Drive Code: <code className="font-mono text-amber-800">{activeToken}</code>
                  </>
                )}
              </span>
            </div>
          )}

          {/* Informational Guidance Box */}
          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-left">
            <div className="flex items-start gap-3">
              <HelpCircle className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-800">What does this mean?</p>
                <p className="leading-relaxed text-slate-600">
                  The recruitment team has temporarily closed registrations for this specific QR code. When the drive is reopened, scanning this exact same QR code will automatically allow you to apply without needing a new link.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              id="select-active-campaign-btn"
              onClick={() => navigate('/apply')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white px-6 py-3 text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 transition-all cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Browse Active Recruitment Drives</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Footer Security / Authenticity Notice */}
        <p className="mt-6 text-center text-xs text-slate-600 font-medium">
          Official recruitment system • Vigilo Recruitment Employee Intake
        </p>
      </div>
    </div>
  );
};
export default ApplicationInactive;
