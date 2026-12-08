import React from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, Sparkles, Briefcase } from 'lucide-react';
import { publicApplicationService } from '@/services/publicApplicationService';

export const Header: React.FC = () => {
  const location = useLocation();
  const pathParts = location.pathname.split('/');
  // /apply/:token or /apply/:token/step-X
  const token =
    pathParts[1] === 'apply' && pathParts[2] && pathParts[2] !== 'new'
      ? pathParts[2]
      : null;

  const { data: application } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
  });

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md shadow-xs transition-all">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand & Portal Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#071328] border border-[#00E5FF]/60 shadow-md shadow-slate-900/10 p-1 shrink-0 overflow-hidden">
            <img
              src="/vigilo_logo.png"
              alt="Vigilo R Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                VIGILO <span className="text-blue-600">R</span> Intake Portal
              </h1>
              <span className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                <Sparkles className="h-2.5 w-2.5 text-blue-600" />
                Live
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-none">
              Official Candidate Registration &amp; Onboarding
            </p>
          </div>
        </div>

        {/* Center / Right: Campaign Badge & Security Indicator */}
        <div className="flex items-center gap-2.5">
          {/* Active Campaign Title Pill (when in candidate flow) */}
          {application?.campaign_title && (
            <div
              className="hidden md:flex items-center gap-1.5 rounded-full bg-indigo-50/90 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200 shadow-2xs"
              title={`Recruitment Drive: ${application.campaign_title}`}
            >
              <Briefcase className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span className="max-w-[220px] lg:max-w-[340px] truncate">
                {application.campaign_title}
              </span>
            </div>
          )}

          {/* Security & Verification Badge */}
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 border border-emerald-200 shadow-2xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden sm:inline">256-Bit SSL</span>
            <span>Verified</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
