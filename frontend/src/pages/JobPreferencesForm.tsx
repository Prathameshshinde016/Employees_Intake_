import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Shield,
  Sparkles,
  Car,
  Package,
  Trash2,
  PhoneCall,
  Check,
  Square,
  AlertCircle,
  ShieldCheck,
  CheckCheck,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  publicApplicationService,
} from '@/services/publicApplicationService';
import {
  getCandidateFormData,
  saveCandidateFormData,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
} from '@/utils/candidateFormStore';
import { getTranslations } from '@/i18n';
import { StepProgressBar } from '@/components/StepProgressBar';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

interface JobRoleOption {
  key: string;
  icon: React.ComponentType<{ className?: string }>;
  activeBorder: string;
  iconActiveBg: string;
  iconDefaultBg: string;
}

const JOB_ROLES: JobRoleOption[] = [
  {
    key: 'SECURITY_GUARD',
    icon: Shield,
    activeBorder: 'border-blue-500 bg-gradient-to-r from-blue-50/90 via-indigo-50/40 to-blue-50/60 text-blue-950 ring-2 ring-blue-500/25 shadow-md shadow-blue-500/10',
    iconActiveBg: 'bg-blue-600 text-white shadow-sm shadow-blue-500/30',
    iconDefaultBg: 'bg-blue-50 text-blue-700',
  },
  {
    key: 'CLEANING_HOUSEKEEPING',
    icon: Sparkles,
    activeBorder: 'border-teal-500 bg-gradient-to-r from-teal-50/90 via-emerald-50/40 to-teal-50/60 text-teal-950 ring-2 ring-teal-500/25 shadow-md shadow-teal-500/10',
    iconActiveBg: 'bg-teal-600 text-white shadow-sm shadow-teal-500/30',
    iconDefaultBg: 'bg-teal-50 text-teal-700',
  },
  {
    key: 'DRIVER',
    icon: Car,
    activeBorder: 'border-amber-500 bg-gradient-to-r from-amber-50/90 via-orange-50/40 to-amber-50/60 text-amber-950 ring-2 ring-amber-500/25 shadow-md shadow-amber-500/10',
    iconActiveBg: 'bg-amber-600 text-white shadow-sm shadow-amber-500/30',
    iconDefaultBg: 'bg-amber-50 text-amber-700',
  },
  {
    key: 'WAREHOUSE_GENERAL_HELPER',
    icon: Package,
    activeBorder: 'border-purple-500 bg-gradient-to-r from-purple-50/90 via-violet-50/40 to-purple-50/60 text-purple-950 ring-2 ring-purple-500/25 shadow-md shadow-purple-500/10',
    iconActiveBg: 'bg-purple-600 text-white shadow-sm shadow-purple-500/30',
    iconDefaultBg: 'bg-purple-50 text-purple-700',
  },
  {
    key: 'SANITARY_WORKER',
    icon: Trash2,
    activeBorder: 'border-emerald-500 bg-gradient-to-r from-emerald-50/90 via-teal-50/40 to-emerald-50/60 text-emerald-950 ring-2 ring-emerald-500/25 shadow-md shadow-emerald-500/10',
    iconActiveBg: 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/30',
    iconDefaultBg: 'bg-emerald-50 text-emerald-700',
  },
  {
    key: 'OTHER',
    icon: PhoneCall,
    activeBorder: 'border-rose-500 bg-gradient-to-r from-rose-50/90 via-pink-50/40 to-rose-50/60 text-rose-950 ring-2 ring-rose-500/25 shadow-md shadow-rose-500/10',
    iconActiveBg: 'bg-rose-600 text-white shadow-sm shadow-rose-500/30',
    iconDefaultBg: 'bg-rose-50 text-rose-700',
  },
];

export const JobPreferencesForm: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const isFromReview = searchParams.get('from') === 'review';

  const [isSaving, setIsSaving] = useState(false);

  // Load public application details
  const {
    data: application,
    isLoading: isAppLoading,
    isError: isAppError,
    error: appError,
  } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
    refetchOnMount: 'always',
  });

  const selectedLanguage = application?.selected_language || 'en';
  const t = getTranslations(selectedLanguage);

  // Guard: Ensure previous steps (Steps 1, 2, 3) are completed before allowing Step 4
  useEffect(() => {
    if (!token) return;
    if (application?.status === 'submitted') {
      navigate(`/apply/${token}/review`, { replace: true });
      return;
    }
    const store = getCandidateFormData(token);
    const step1Val = validateStep1(store.personal);
    if (!step1Val.isValid) {
      navigate(`/apply/${token}/step-1`, { replace: true });
      return;
    }
    const step2Val = validateStep2(store.address);
    if (!step2Val.isValid) {
      navigate(`/apply/${token}/step-2`, { replace: true });
      return;
    }
    const step3Val = validateStep3(store.document_readiness);
    if (!step3Val.isValid) {
      navigate(`/apply/${token}/step-3`, { replace: true });
      return;
    }
  }, [token, application?.status, navigate]);

  // Selected job roles state loaded from local candidate store
  const storeData = getCandidateFormData(token || '');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(storeData.job_preferences || []);

  // Validation error
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Populate data when application loads or resumes
  useEffect(() => {
    const current = getCandidateFormData(token || '');
    if (current.job_preferences && current.job_preferences.length > 0) {
      setSelectedRoles(current.job_preferences);
    } else if (application?.job_preferences && Array.isArray(application.job_preferences)) {
      setSelectedRoles(application.job_preferences);
    }
  }, [application?.job_preferences, token]);

  // Persist roles to local candidate storage
  const persistJobPreferences = (roles: string[]) => {
    if (!token) return;
    saveCandidateFormData(token, {
      job_preferences: roles,
    });
  };

  // Toggle role selection
  const handleToggleRole = (roleKey: string) => {
    const isCurrentlySelected = selectedRoles.includes(roleKey);
    let nextRoles: string[];
    if (isCurrentlySelected) {
      nextRoles = selectedRoles.filter((r) => r !== roleKey);
    } else {
      nextRoles = [...selectedRoles, roleKey];
    }
    setSelectedRoles(nextRoles);
    if (nextRoles.length > 0) {
      setErrorMessage(null);
    }
    persistJobPreferences(nextRoles);
  };

  // Select all roles
  const handleSelectAll = () => {
    const allRoleKeys = JOB_ROLES.map((r) => r.key);
    setSelectedRoles(allRoleKeys);
    setErrorMessage(null);
    persistJobPreferences(allRoleKeys);
  };

  // Clear all roles
  const handleClearAll = () => {
    setSelectedRoles([]);
    persistJobPreferences([]);
  };

  // Continue to Review
  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const valResult = validateStep4(selectedRoles);
    if (!valResult.isValid) {
      setErrorMessage(t.step4.errors.role_required);
      return;
    }

    persistJobPreferences(selectedRoles);

    try {
      setIsSaving(true);
      await publicApplicationService.updateJobPreferences(
        token || '',
        { job_roles: selectedRoles },
        true
      );

      await queryClient.invalidateQueries({ queryKey: ['public-application', token] });
      navigate(`/apply/${token}/review`);
    } catch (err: any) {
      console.error('Failed to save Step 4 details:', err);
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : (detail?.message || 'Failed to save job preferences. Please check your connection and try again.');
      setErrorMessage(String(msg));
    } finally {
      setIsSaving(false);
    }
  };

  // Loading state
  if (isAppLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">Loading application...</p>
        </div>
      </div>
    );
  }

  // Error state (404 or 410)
  if (isAppError) {
    const status = (appError as any)?.response?.status;
    const isGone = status === 403 || status === 410;
    if (isGone) {
      return <ApplicationInactive token={token} message={(appError as any)?.response?.data?.detail} />;
    }
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Application Link Unavailable
          </h2>
          <p className="text-xs text-slate-500">
            {(appError as any)?.response?.data?.detail || 'Invalid or expired application link.'}
          </p>
          <div className="pt-2">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 py-6 sm:py-10">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        {/* Top Navigation */}
        <div className="mb-4 flex items-center justify-between">
          <Link
            to={isFromReview ? `/apply/${token}/review` : `/apply/${token}/step-3`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : t.step4.buttons.back}</span>
          </Link>
        </div>

        {/* Interactive Step Progress Tracker */}
        <StepProgressBar currentStep={4} />

        {/* Form Container Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-8 shadow-xl shadow-slate-200/50">
          {/* Active Campaign Title Banner */}
          {application?.campaign_title && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50/90 border border-blue-200/80 px-3.5 py-2 text-xs text-blue-900 shadow-2xs mb-5">
              <Briefcase className="h-4 w-4 text-blue-600 shrink-0" />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-blue-950">Active Campaign:</span>
                <span className="font-bold text-blue-700">{application.campaign_title}</span>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex items-start gap-4 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-indigo-600 text-white shadow-md shadow-violet-600/25 shrink-0">
              <Briefcase className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="rounded-full bg-violet-100/80 px-2.5 py-0.5 font-bold uppercase tracking-wider text-violet-800 text-[10px] border border-violet-200/60">
                  Step 4 of 4
                </span>
                <span className="text-[11px] font-mono text-slate-400 uppercase">
                  Lang: {selectedLanguage}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                {t.step4.title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {t.step4.subtitle}
              </p>
            </div>
          </div>

          {/* Quick Selection Actions */}
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-5 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-600 font-medium">
                Roles: <strong className="text-violet-800 font-bold">{selectedRoles.length}</strong> of {JOB_ROLES.length}
              </span>
              {selectedRoles.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 animate-in fade-in">
                  <Check className="h-2.5 w-2.5" /> Selected
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSelectAll}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700 hover:bg-violet-100 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t.step4.buttons.select_all}</span>
              </button>
              {selectedRoles.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t.step4.buttons.clear_all}</span>
                </button>
              )}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleContinue} className="space-y-4">
            {/* Validation Error Banner */}
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* SIX JOB ROLE OPTIONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {JOB_ROLES.map(({ key, icon: Icon, activeBorder, iconActiveBg, iconDefaultBg }) => {
                const isSelected = selectedRoles.includes(key);
                const roleLabel =
                  t.step4.roles[key as keyof typeof t.step4.roles] || key;

                return (
                  <button
                    key={key}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    id={`job-role-${key.toLowerCase().replace(/_/g, '-')}`}
                    onClick={() => handleToggleRole(key)}
                    className={`w-full text-left flex items-center justify-between gap-3 rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 focus:outline-none focus:ring-4 cursor-pointer active:scale-98 min-h-[64px] ${
                      isSelected
                        ? activeBorder
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-all ${
                          isSelected ? iconActiveBg : iconDefaultBg
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-bold leading-tight truncate">
                        {roleLabel}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {isSelected ? (
                        <div className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <Square className="h-5 w-5 text-slate-300" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="submit"
                id="submit-step-4"
                disabled={isSaving}
                className="w-full sm:flex-1 order-1 sm:order-2 min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-700 hover:to-indigo-800 active:scale-[0.99] disabled:opacity-60 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Briefcase className="h-4 w-4 animate-spin" />
                    <span>Saving Preferences...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isFromReview
                        ? (t.review?.buttons?.save_and_return || 'Save & Return to Review')
                        : (t.step4.buttons.continue || 'Review Application')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <Link
                to={isFromReview ? `/apply/${token}/review` : `/apply/${token}/step-3`}
                className="w-full sm:w-auto order-2 sm:order-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : t.step4.buttons.back}</span>
              </Link>
            </div>
          </form>
        </div>

        {/* Security / Privacy Assurance */}
        <div className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>All fields are mandatory before final submission.</span>
        </div>
      </div>
    </div>
  );
};
