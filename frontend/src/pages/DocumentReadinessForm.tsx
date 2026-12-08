import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  FileCheck2,
  CreditCard,
  Landmark,
  Check,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck,
  Info,
  Sparkles,
  Briefcase,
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
} from '@/utils/candidateFormStore';
import { getTranslations } from '@/i18n';
import { StepProgressBar } from '@/components/StepProgressBar';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

export const DocumentReadinessForm: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const isFromReview = searchParams.get('from') === 'review';

  const [isSaving, setIsSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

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

  // Guard: Ensure previous steps (Step 1 and Step 2) are completed before allowing Step 3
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
  }, [token, application?.status, navigate]);

  // Three-state fields loaded from candidate store: null = unanswered, true = Yes, false = No
  const storeData = getCandidateFormData(token || '');
  const [hasPanCard, setHasPanCard] = useState<boolean | null>(
    storeData.document_readiness?.has_pan_card !== undefined ? storeData.document_readiness.has_pan_card : null
  );
  const [hasActiveBankAccount, setHasActiveBankAccount] = useState<boolean | null>(
    storeData.document_readiness?.has_active_bank_account !== undefined ? storeData.document_readiness.has_active_bank_account : null
  );

  // Field validation errors
  const [fieldErrors, setFieldErrors] = useState<{
    pan?: string;
    bank?: string;
  }>({});

  // Populate data when application loads or resumes
  useEffect(() => {
    const current = getCandidateFormData(token || '');
    if (current.document_readiness) {
      if (current.document_readiness.has_pan_card !== undefined) {
        setHasPanCard(current.document_readiness.has_pan_card);
      }
      if (current.document_readiness.has_active_bank_account !== undefined) {
        setHasActiveBankAccount(current.document_readiness.has_active_bank_account);
      }
    } else if (application?.document_readiness) {
      if (application.document_readiness.has_pan_card !== undefined) {
        setHasPanCard(application.document_readiness.has_pan_card);
      }
      if (application.document_readiness.has_active_bank_account !== undefined) {
        setHasActiveBankAccount(application.document_readiness.has_active_bank_account);
      }
    }
  }, [application?.document_readiness, token]);

  // Persist answers to candidate store
  const persistDocReadiness = (updates: Partial<{
    has_pan_card: boolean | null;
    has_active_bank_account: boolean | null;
  }>) => {
    if (!token) return;
    saveCandidateFormData(token, {
      document_readiness: {
        has_pan_card: updates.has_pan_card !== undefined ? updates.has_pan_card : hasPanCard,
        has_active_bank_account: updates.has_active_bank_account !== undefined ? updates.has_active_bank_account : hasActiveBankAccount,
      },
    });
  };

  // Handle PAN Card answer selection
  const handlePanSelection = (value: boolean) => {
    if (application?.status === 'submitted') return;
    setHasPanCard(value);
    setFieldErrors((prev) => ({ ...prev, pan: undefined }));
    persistDocReadiness({ has_pan_card: value });
  };

  // Handle Bank Account answer selection
  const handleBankSelection = (value: boolean) => {
    if (application?.status === 'submitted') return;
    setHasActiveBankAccount(value);
    setFieldErrors((prev) => ({ ...prev, bank: undefined }));
    persistDocReadiness({ has_active_bank_account: value });
  };

  // Continue to Step 4
  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const valResult = validateStep3({
      has_pan_card: hasPanCard,
      has_active_bank_account: hasActiveBankAccount,
    });

    if (!valResult.isValid) {
      setFieldErrors(valResult.errors);
      return;
    }

    persistDocReadiness({
      has_pan_card: hasPanCard,
      has_active_bank_account: hasActiveBankAccount,
    });

    try {
      setIsSaving(true);
      await publicApplicationService.updateDocumentReadiness(token || '', {
        has_pan_card: hasPanCard,
        has_active_bank_account: hasActiveBankAccount,
      });

      await queryClient.invalidateQueries({ queryKey: ['public-application', token] });

      // Navigate to Review or Step 4
      if (isFromReview) {
        navigate(`/apply/${token}/review`);
      } else {
        navigate(`/apply/${token}/step-4`);
      }
    } catch (err: any) {
      console.error('Failed to save Step 3 details:', err);
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : (detail?.message || 'Failed to save document readiness details. Please check your connection and try again.');
      setServerError(String(msg));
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

  // Error state (404, 403 or 410)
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
            to={isFromReview ? `/apply/${token}/review` : `/apply/${token}/step-2`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : t.step3.buttons.back}</span>
          </Link>
        </div>

        {/* Interactive Step Progress Tracker */}
        <StepProgressBar currentStep={3} />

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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 shrink-0">
              <FileCheck2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 font-bold uppercase tracking-wider text-emerald-800 text-[10px] border border-emerald-200/60">
                  Step 3 of 4
                </span>
                <span className="text-[11px] font-mono text-slate-400 uppercase">
                  Lang: {selectedLanguage}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                {t.step3.title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {t.step3.subtitle}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleContinue} className="space-y-6">
            {/* QUESTION 1: PAN Card */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
                fieldErrors.pan
                  ? 'border-rose-300 bg-rose-50/30'
                  : hasPanCard === true
                  ? 'border-emerald-300 bg-emerald-50/20 shadow-sm'
                  : hasPanCard === false
                  ? 'border-slate-300 bg-slate-50/50'
                  : 'border-slate-200 bg-slate-50/30 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-3.5 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-sm shrink-0">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-bold text-slate-900 block">
                      {t.step3.pan.question} <span className="text-rose-500">*</span>
                    </label>
                    {hasPanCard !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                        <Check className="h-2.5 w-2.5" /> Answered
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.step3.pan.help}
                  </p>
                </div>
              </div>

              {/* Yes / No Options */}
              <div
                role="radiogroup"
                aria-label={t.step3.pan.question}
                className="grid grid-cols-2 gap-3"
              >
                {/* YES option */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={hasPanCard === true}
                  id="pan-card-yes"
                  onClick={() => handlePanSelection(true)}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border py-3.5 px-4 text-sm font-bold transition-all focus:outline-none focus:ring-4 min-h-[50px] cursor-pointer active:scale-95 ${
                    hasPanCard === true
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-500/50'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30'
                  }`}
                >
                  <CheckCircle2 className={`h-4 w-4 shrink-0 ${hasPanCard === true ? 'text-white' : 'text-slate-400'}`} />
                  <span>{t.step3.options.yes}</span>
                </button>

                {/* NO option */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={hasPanCard === false}
                  id="pan-card-no"
                  onClick={() => handlePanSelection(false)}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border py-3.5 px-4 text-sm font-bold transition-all focus:outline-none focus:ring-4 min-h-[50px] cursor-pointer active:scale-95 ${
                    hasPanCard === false
                      ? 'border-slate-800 bg-slate-800 text-white shadow-md ring-2 ring-slate-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <XCircle className={`h-4 w-4 shrink-0 ${hasPanCard === false ? 'text-white' : 'text-slate-400'}`} />
                  <span>{t.step3.options.no}</span>
                </button>
              </div>

              {/* Field validation error */}
              {fieldErrors.pan && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{fieldErrors.pan}</span>
                </div>
              )}
            </div>

            {/* QUESTION 2: Active Bank Account */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
                fieldErrors.bank
                  ? 'border-rose-300 bg-rose-50/30'
                  : hasActiveBankAccount === true
                  ? 'border-emerald-300 bg-emerald-50/20 shadow-sm'
                  : hasActiveBankAccount === false
                  ? 'border-slate-300 bg-slate-50/50'
                  : 'border-slate-200 bg-slate-50/30 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-3.5 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-sm shrink-0">
                  <Landmark className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-bold text-slate-900 block">
                      {t.step3.bank.question} <span className="text-rose-500">*</span>
                    </label>
                    {hasActiveBankAccount !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                        <Check className="h-2.5 w-2.5" /> Answered
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.step3.bank.help}
                  </p>
                </div>
              </div>

              {/* Yes / No Options */}
              <div
                role="radiogroup"
                aria-label={t.step3.bank.question}
                className="grid grid-cols-2 gap-3"
              >
                {/* YES option */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={hasActiveBankAccount === true}
                  id="bank-account-yes"
                  onClick={() => handleBankSelection(true)}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border py-3.5 px-4 text-sm font-bold transition-all focus:outline-none focus:ring-4 min-h-[50px] cursor-pointer active:scale-95 ${
                    hasActiveBankAccount === true
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-500/50'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30'
                  }`}
                >
                  <CheckCircle2 className={`h-4 w-4 shrink-0 ${hasActiveBankAccount === true ? 'text-white' : 'text-slate-400'}`} />
                  <span>{t.step3.options.yes}</span>
                </button>

                {/* NO option */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={hasActiveBankAccount === false}
                  id="bank-account-no"
                  onClick={() => handleBankSelection(false)}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border py-3.5 px-4 text-sm font-bold transition-all focus:outline-none focus:ring-4 min-h-[50px] cursor-pointer active:scale-95 ${
                    hasActiveBankAccount === false
                      ? 'border-slate-800 bg-slate-800 text-white shadow-md ring-2 ring-slate-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <XCircle className={`h-4 w-4 shrink-0 ${hasActiveBankAccount === false ? 'text-white' : 'text-slate-400'}`} />
                  <span>{t.step3.options.no}</span>
                </button>
              </div>

              {/* Field validation error */}
              {fieldErrors.bank && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{fieldErrors.bank}</span>
                </div>
              )}
            </div>

            {/* Checklist Completion Sparkle Banner */}
            {hasPanCard !== null && hasActiveBankAccount !== null && (
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 text-xs font-semibold text-emerald-900 flex items-center gap-3 shadow-xs animate-in fade-in">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-bold text-emerald-950">
                    Document Checklist Ready!
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    You're ready to proceed to Job Preferences.
                  </p>
                </div>
              </div>
            )}

            {/* Helpful Declaration Info Callout */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 text-xs text-slate-600 flex items-start gap-3">
              <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                This declaration helps us prepare your onboarding checklist. Document numbers or physical copies are not required at this stage.
              </p>
            </div>

            {/* Server Save Error Alert */}
            {serverError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-center gap-2" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="submit"
                id="submit-step-3"
                disabled={isSaving}
                className="w-full sm:flex-1 order-1 sm:order-2 min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 active:scale-[0.99] disabled:opacity-60 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Saving Details...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isFromReview
                        ? (t.review?.buttons?.save_and_return || 'Save & Return to Review')
                        : (t.step3.buttons.continue || 'Continue to Job Preferences')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <Link
                to={isFromReview ? `/apply/${token}/review` : `/apply/${token}/step-2`}
                className="w-full sm:w-auto order-2 sm:order-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : t.step3.buttons.back}</span>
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
