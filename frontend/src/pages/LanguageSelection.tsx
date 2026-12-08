import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Loader2, AlertCircle, UserCheck, Globe2, Briefcase, RefreshCw } from 'lucide-react';
import type { Language } from '@/types';
import { publicApplicationService } from '@/services/publicApplicationService';
import { applicationService } from '@/services/applicationService';
import { saveCandidateFormData, getCandidateFormData } from '@/utils/candidateFormStore';
import { AudioHelp } from '@/components/language/AudioHelp';
import { LanguageList } from '@/components/language/LanguageList';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

const CTA_LABELS: Record<Language, string> = {
  en: 'Continue in English',
  hi: 'आगे बढ़ें (Continue)',
  ta: 'தொடரவும் (Continue)',
  te: 'కొనసాగించండి (Continue)',
  bn: 'এগিয়ে যান (Continue)',
  mr: 'पुढे सुरू ठेवा (Continue)',
  gu: 'આગળ વધો (Continue)',
  kn: 'ಮುಂದುವರಿಯಿರಿ (Continue)',
};

export const LanguageSelection: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [selectedLanguage, setSelectedLanguage] = useState<Language>('en');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Fetch current application state from backend
  const {
    data: application,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
    retry: 1,
  });

  // 2. Resume behavior: populate selectedLanguage from database state on load/refresh
  useEffect(() => {
    if (application?.status === 'submitted') {
      applicationService
        .resolveSession(token || '')
        .then((res) => {
          if (res.is_new_session && res.active_token !== token) {
            navigate(`/apply/${res.active_token}`, { replace: true });
          } else {
            navigate(`/apply/${token}/review`, { replace: true });
          }
        })
        .catch(() => {
          navigate(`/apply/${token}/review`, { replace: true });
        });
    } else if (application?.selected_language) {
      setSelectedLanguage(application.selected_language);
    } else if (token) {
      const stored = getCandidateFormData(token);
      if (stored.selected_language) {
        setSelectedLanguage(stored.selected_language);
      }
    }
  }, [application?.status, application?.selected_language, navigate, token]);

  const handleContinue = () => {
    setErrorMessage(null);
    if (token) {
      saveCandidateFormData(token, { selected_language: selectedLanguage });
    }
    navigate(`/apply/${token}/step-1`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 mb-4" />
        <p className="text-sm font-medium text-slate-600">Loading candidate application...</p>
      </div>
    );
  }

  if (isError || !application) {
    const errorStatus = (error as any)?.response?.status;
    const errorDetail =
      (error as any)?.response?.data?.detail ||
      (errorStatus === 410
        ? 'This application link is currently inactive.'
        : 'Invalid or expired application link.');

    const isInactive =
      errorStatus === 403 ||
      errorStatus === 410 ||
      (typeof errorDetail === 'string' && errorDetail.toLowerCase().includes('inactive'));

    if (isInactive) {
      return <ApplicationInactive token={token} message={typeof errorDetail === 'string' ? errorDetail : undefined} />;
    }

    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-3">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-rose-900">
            Application Link Unavailable
          </h2>
          <p className="mt-2 text-sm text-rose-700 leading-relaxed font-medium">
            {typeof errorDetail === 'string'
              ? errorDetail
              : 'Invalid or expired application link.'}
          </p>
          <div className="mt-6 flex items-center justify-center">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-rose-300 px-4 py-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const ctaText = CTA_LABELS[selectedLanguage] || 'Continue';

  return (
    <div className="min-h-screen bg-slate-50/50 pb-28 md:pb-16">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8 space-y-5">
        {/* If existing draft has personal data, display a subtle resume info */}
        {(application.personal?.full_name || application.personal?.mobile_number) && (
          <div className="rounded-2xl border border-blue-200/80 bg-blue-50/80 p-3.5 text-xs text-blue-900 flex items-center gap-2.5 shadow-2xs">
            <UserCheck className="h-4 w-4 text-blue-700 shrink-0" />
            <p className="font-medium text-blue-950">
              Resuming saved draft: <span className="font-bold">{application.personal.full_name || application.personal.mobile_number}</span>
            </p>
          </div>
        )}

        {/* Clean, Compact Header */}
        <div className="space-y-2">
          {/* Active Campaign Title Banner */}
          {application?.campaign_title && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50/90 border border-blue-200/80 px-3.5 py-2 text-xs text-blue-900 shadow-2xs">
              <Briefcase className="h-4 w-4 text-blue-600 shrink-0" />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-blue-950">Active Campaign:</span>
                <span className="font-bold text-blue-700">{application.campaign_title}</span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200/80">
              <Globe2 className="h-3.5 w-3.5 text-indigo-600" />
              Step 1 of 4 • Language Setup
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-2 pt-1">
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold tracking-tight text-slate-900">
              Choose Your Language
            </h1>
            <span className="text-lg sm:text-xl font-bold text-slate-500">
              / अपनी भाषा चुनें
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Select your preferred language to proceed with your onboarding application.
          </p>
        </div>

        {/* Audio Assistance Card */}
        <AudioHelp selectedLanguage={selectedLanguage} />

        {/* 8 Languages Grid */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Available Languages (8)
            </span>
            <span className="text-xs text-indigo-600 font-semibold">
              Tap any language to select
            </span>
          </div>

          <LanguageList
            selectedLanguage={selectedLanguage}
            onSelectLanguage={(lang) => {
              setSelectedLanguage(lang);
              setErrorMessage(null);
            }}
          />
        </div>

        {/* Error notification banner if save fails */}
        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Short Trust & Autosave Badge */}
        <div className="pt-2 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          <span>⚡ 2-min quick onboarding • Autosaved</span>
        </div>
      </div>

      {/* Sticky Bottom Action Area */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3.5 shadow-lg backdrop-blur-md">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-4">
          <div className="hidden sm:block text-xs text-slate-500">
            Selected: <span className="font-bold text-slate-800 uppercase">{selectedLanguage}</span>
          </div>
          <button
            type="button"
            onClick={handleContinue}
            className="w-full sm:w-auto ml-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/25 transition-all active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>{ctaText}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
export default LanguageSelection;
