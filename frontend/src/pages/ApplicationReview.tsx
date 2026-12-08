import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Edit2,
  Briefcase,
  Check,
  Send,
  Loader2,
  Sparkles,
  User,
  MapPin,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { StepProgressBar } from '@/components/StepProgressBar';
import {
  publicApplicationService,
  CompleteApplicationPayload,
} from '@/services/publicApplicationService';
import {
  getCandidateFormData,
  clearCandidateFormData,
  saveCandidateFormData,
  validateAllSteps,
  CandidateFormData,
} from '@/utils/candidateFormStore';
import type { Language } from '@/types';
import { getTranslations } from '@/i18n';
import { apiClient } from '@/lib/apiClient';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

export const ApplicationReview: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [validationDetails, setValidationDetails] = useState<Record<string, string[]> | null>(null);
  const [isDriveInactive, setIsDriveInactive] = useState(false);

  const {
    data: application,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['public-application', token],
    queryFn: () => publicApplicationService.getPublicApplication(token || ''),
    enabled: Boolean(token),
    refetchOnMount: 'always',
  });

  const selectedLanguage = application?.selected_language || 'en';
  const t = getTranslations(selectedLanguage);

  // If already submitted in MySQL, redirect immediately to dedicated Application Success page
  if (application?.status === 'submitted') {
    return <Navigate to={`/apply/${token}/success`} replace />;
  }

  // Merge client storage and backend MySQL application data intelligently, prioritizing non-empty values
  const mergedData = useMemo<CandidateFormData>(() => {
    const rawLocal = getCandidateFormData(token || '');
    const appPersonal = application?.personal;
    const appAddress = application?.address;
    const appDocs = application?.document_readiness;
    const appJobs = application?.job_preferences;

    return {
      selected_language: (application?.selected_language || rawLocal.selected_language || 'en') as Language,
      personal: {
        full_name: (appPersonal?.full_name || rawLocal.personal?.full_name || '').trim(),
        mobile_number: (appPersonal?.mobile_number || rawLocal.personal?.mobile_number || '').trim(),
        date_of_birth: (appPersonal?.date_of_birth ? String(appPersonal.date_of_birth).split('T')[0] : '') || rawLocal.personal?.date_of_birth || '',
        gender: ((appPersonal?.gender || rawLocal.personal?.gender || '') as 'male' | 'female' | 'other' | ''),
        profile_photo_path: appPersonal?.profile_photo_path || rawLocal.personal?.profile_photo_path || null,
      },
      address: {
        present_address: (appAddress?.present_address || rawLocal.address?.present_address || '').trim(),
        current_pincode: (appAddress?.current_pincode || rawLocal.address?.current_pincode || '').trim(),
        city: (appAddress?.city || rawLocal.address?.city || '').trim(),
        state: (appAddress?.state || rawLocal.address?.state || '').trim(),
        permanent_same_as_present: appAddress?.permanent_same_as_present ?? rawLocal.address?.permanent_same_as_present ?? true,
        permanent_address: (appAddress?.permanent_address || rawLocal.address?.permanent_address || '').trim(),
      },
      document_readiness: {
        has_pan_card: appDocs?.has_pan_card ?? rawLocal.document_readiness?.has_pan_card ?? null,
        has_active_bank_account: appDocs?.has_active_bank_account ?? rawLocal.document_readiness?.has_active_bank_account ?? null,
      },
      job_preferences: (appJobs && appJobs.length > 0)
        ? appJobs
        : (rawLocal.job_preferences && rawLocal.job_preferences.length > 0 ? rawLocal.job_preferences : []),
    };
  }, [token, application]);

  // Synchronize merged non-empty data back into sessionStorage so navigating back or refreshing preserves everything
  useEffect(() => {
    if (token && (application || mergedData.personal.full_name)) {
      saveCandidateFormData(token, mergedData);
    }
  }, [token, application, mergedData]);

  const validationCheck = validateAllSteps(mergedData);

  // Submission mutation: commits entire application atomically to backend
  const submitMutation = useMutation({
    mutationFn: (payload: CompleteApplicationPayload) =>
      publicApplicationService.submitApplication(token || '', payload),
    onSuccess: (data) => {
      setSubmissionError(null);
      setValidationDetails(null);
      // Clear local client form storage upon successful atomic commit
      clearCandidateFormData(token || '');
      const activeToken = data.session_token || token;
      const updatedState = {
        valid: true,
        token: activeToken,
        parent_token: data.parent_token || application?.parent_token,
        status: 'submitted',
        reference_number: data.reference_number,
        submitted_at: data.submitted_at,
        selected_language: (data.selected_language || application?.selected_language || 'en') as Language,
        personal: mergedData.personal,
        address: mergedData.address,
        document_readiness: mergedData.document_readiness,
        job_preferences: mergedData.job_preferences,
      };
      queryClient.setQueryData(['public-application', activeToken], (old: any) => ({
        ...(old || {}),
        ...updatedState,
      }));
      if (token && token !== activeToken) {
        queryClient.setQueryData(['public-application', token], (old: any) => ({
          ...(old || {}),
          ...updatedState,
        }));
      }

      // Automatically navigate to dedicated Application Success page
      navigate(`/apply/${activeToken}/success`, {
        replace: true,
        state: {
          reference_number: data.reference_number,
          submitted_at: data.submitted_at,
          campaign_title: application?.campaign_title,
          parent_token: data.parent_token || application?.parent_token,
        },
      });
    },
    onError: (err: any) => {
      const responseData = err?.response?.data;
      const status = err?.response?.status;

      if (status === 403 || status === 410) {
        setIsDriveInactive(true);
        const serverMsg =
          responseData?.detail?.message ||
          (typeof responseData?.detail === 'string' ? responseData.detail : null) ||
          'This recruitment drive is currently inactive. You cannot apply through this QR code at the moment. Please contact the recruiter for more information.';
        setSubmissionError(serverMsg);
        return;
      }

      if (status === 422) {
        setSubmissionError(t.review.errors.validation_failed);
        if (responseData?.detail?.errors) {
          setValidationDetails(responseData.detail.errors);
        } else if (Array.isArray(responseData?.detail)) {
          const fieldErrors: Record<string, string[]> = {
            validation: responseData.detail.map((e: any) => {
              const field = Array.isArray(e.loc) ? e.loc.slice(-1)[0] : 'field';
              return `${field}: ${e.msg}`;
            }),
          };
          setValidationDetails(fieldErrors);
        } else if (typeof responseData?.detail === 'string') {
          setSubmissionError(responseData.detail);
        }
      } else if (status === 409) {
        const detailMsg =
          responseData?.detail?.message ||
          (typeof responseData?.detail === 'string' ? responseData.detail : null);
        if (detailMsg && detailMsg.toLowerCase().includes('mobile')) {
          setSubmissionError(detailMsg);
        } else {
          setSubmissionError(detailMsg || t.review.errors.already_submitted);
          refetch();
        }
      } else {
        const serverMsg =
          responseData?.detail?.message ||
          (typeof responseData?.detail === 'string' ? responseData.detail : null) ||
          responseData?.message;

        if (serverMsg) {
          setSubmissionError(serverMsg);
        } else if (err?.code === 'ECONNABORTED' || err?.message?.toLowerCase().includes('timeout')) {
          setSubmissionError(
            'Submission timed out while connecting to the server. Please check your Wi-Fi connection and try again.'
          );
        } else if (!err?.response) {
          const apiTarget = apiClient.defaults.baseURL || window.location.origin;
          setSubmissionError(
            `Unable to connect to the backend server (${apiTarget}). Please ensure your phone is connected to the same Wi-Fi network as the server.`
          );
        } else {
          setSubmissionError(
            `Failed to submit application (HTTP ${status || 'Error'}). Please check your connection and try again.`
          );
        }
      }
    },
  });

  const handleFormSubmit = () => {
    const valResult = validateAllSteps(mergedData);
    if (!valResult.isValid) {
      setSubmissionError('Incomplete application: Every mandatory field must be filled and verified before submission.');
      setValidationDetails(valResult.errorsByStep);
      // Automatically navigate to the first incomplete step
      if (valResult.firstIncompleteStep) {
        navigate(`/apply/${token}/step-${valResult.firstIncompleteStep}`);
      }
      return;
    }

    submitMutation.mutate({
      personal: {
        full_name: mergedData.personal.full_name,
        mobile_number: mergedData.personal.mobile_number,
        date_of_birth: mergedData.personal.date_of_birth,
        gender: mergedData.personal.gender as 'male' | 'female' | 'other',
        profile_photo_path: mergedData.personal.profile_photo_path || '',
      },
      address: {
        present_address: mergedData.address.present_address,
        current_pincode: mergedData.address.current_pincode,
        city: mergedData.address.city,
        state: mergedData.address.state,
        permanent_same_as_present: mergedData.address.permanent_same_as_present,
        permanent_address: mergedData.address.permanent_address,
      },
      document_readiness: {
        has_pan_card: mergedData.document_readiness.has_pan_card!,
        has_active_bank_account: mergedData.document_readiness.has_active_bank_account!,
      },
      job_preferences: mergedData.job_preferences,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-slate-600 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          <span className="text-sm font-medium">Loading application review...</span>
        </div>
      </div>
    );
  }

  if (isDriveInactive) {
    return <ApplicationInactive token={token} campaignTitle={application?.campaign_title} />;
  }

  if (isError || !application) {
    const errorStatus = (error as any)?.response?.status;
    const errorDetail = (error as any)?.response?.data?.detail;
    const isInactive =
      errorStatus === 410 ||
      (typeof errorDetail === 'string' && errorDetail.toLowerCase().includes('inactive'));

    if (isInactive) {
      return <ApplicationInactive token={token} campaignTitle={application?.campaign_title} />;
    }

    const status = (error as any)?.response?.status;
    const isGone = status === 403 || status === 410;
    if (isGone) {
      return <ApplicationInactive token={token} message={(error as any)?.response?.data?.detail} />;
    }

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-6 rounded-2xl shadow-sm border border-rose-200 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Application Link Unavailable
          </h2>
          <p className="text-xs text-slate-600">
            {(error as any)?.response?.data?.detail || 'Invalid or expired application link.'}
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

  const personal = mergedData.personal;
  const address = mergedData.address;
  const docReadiness = mergedData.document_readiness;
  const jobPreferences = mergedData.job_preferences;

  // Helper formatting for DOB
  const formatDob = (dobString?: string | null) => {
    if (!dobString) return '—';
    try {
      const [year, month, day] = dobString.split('-');
      if (year && month && day) {
        return `${day}-${month}-${year}`;
      }
      return dobString;
    } catch {
      return dobString;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6 pb-36 sm:pb-28">
        {/* Step Progress Milestone Bar */}
        <StepProgressBar currentStep={5} />

        {/* Navigation back */}
        <div className="flex items-center justify-between">
          <Link
            to={`/apply/${token}/step-4`}
            id="back-to-step-4-link"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.review.buttons.back}
          </Link>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-500">
            <span className="rounded-full bg-white px-3 py-1 border border-slate-200 uppercase shadow-2xs">
              {selectedLanguage}
            </span>
          </div>
        </div>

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

        {/* ============================================================== */}
        {/* CANDIDATE APPLICATION REVIEW BANNER                           */}
        {/* ============================================================== */}
        <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50 via-indigo-50/50 to-violet-50/40 p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs">
                <Sparkles className="h-3 w-3" />
                Review Application • Step 5 of 5
              </span>
              <h1 className="text-xl font-black text-slate-900 pt-2.5">
                {t.review.title}
              </h1>
              <p className="text-xs text-slate-600 pt-0.5">
                {t.review.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Pre-submission Incomplete Check Banner */}
        {!validationCheck.isValid && (
          <div
            id="incomplete-application-banner"
            className="rounded-2xl border-2 border-rose-300 bg-rose-50/95 p-5 text-xs text-rose-950 space-y-3 shadow-md"
          >
            <div className="flex items-center gap-2 text-sm font-black text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>Registration Incomplete – Missing Mandatory Fields</span>
            </div>
            <p className="text-xs text-rose-800 font-medium">
              Every field across all candidate registration steps is compulsory. Please complete all missing fields before submitting:
            </p>
            <ul className="list-disc list-inside space-y-1 font-semibold text-rose-900 pl-2">
              {validationCheck.missingFields.map((field, idx) => (
                <li key={idx}>{field}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => navigate(`/apply/${token}/step-${validationCheck.firstIncompleteStep}`)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 text-white font-bold px-4 py-2 text-xs hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
            >
              <span>Go to Step {validationCheck.firstIncompleteStep} to Complete</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Validation Error Banner (Submission attempt failed) */}
        {submissionError && (
          <div
            id="submission-error-banner"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 space-y-2 animate-in fade-in"
          >
            <div className="flex items-center gap-2 font-bold text-rose-800">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{submissionError}</span>
            </div>
            {validationDetails && (
              <div className="pl-6 space-y-1">
                {Object.entries(validationDetails).map(([stepKey, errs]) => (
                  <div key={stepKey} className="text-[11px] space-y-0.5">
                    <span className="font-semibold uppercase text-rose-950">
                      {stepKey.replace('_', ' ')}:
                    </span>
                    <ul className="list-disc list-inside text-rose-800 pl-1">
                      {errs.map((e, idx) => (
                        <li key={idx}>{e}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate(`/apply/${token}/step-1`)}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 transition-colors shadow-2xs"
              >
                <Edit2 className="h-3 w-3" />
                Edit Personal / Mobile Details
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 1: PERSONAL IDENTITY                                  */}
        {/* ============================================================== */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50/70 to-slate-50/40 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {t.review.sections.personal}
                </h2>
                <p className="text-[10px] text-slate-400 font-medium">Step 1 Details</p>
              </div>
            </div>
            <button
              type="button"
              id="edit-step-1-btn"
              onClick={() => navigate(`/apply/${token}/step-1?from=review`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50 transition-colors shadow-2xs active:scale-95"
            >
              <Edit2 className="h-3 w-3" />
              {t.review.buttons.edit}
            </button>
          </div>

          <div className="p-5">
            <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {t.review.fields.full_name}
                  </div>
                  <div id="review-full-name" className="text-sm font-bold text-slate-900 pt-0.5">
                    {personal?.full_name || '—'}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {t.review.fields.mobile_number}
                  </div>
                  <div id="review-mobile-number" className="text-sm font-mono font-bold text-slate-900 pt-0.5">
                    {personal?.mobile_number || '—'}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {t.review.fields.date_of_birth}
                  </div>
                  <div id="review-dob" className="text-sm font-medium text-slate-900 pt-0.5">
                    {formatDob(personal?.date_of_birth)}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    {t.review.fields.gender}
                  </div>
                  <div id="review-gender" className="text-sm font-medium text-slate-900 pt-0.5 capitalize">
                    {personal?.gender
                      ? t.step1.fields.gender.options[personal.gender as keyof typeof t.step1.fields.gender.options] ||
                        personal.gender
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Secure Token Photo Preview */}
              <div className="shrink-0 flex flex-col items-center sm:items-end">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider pb-1">
                  {t.review.fields.profile_photo}
                </div>
                {personal?.profile_photo_path ? (
                  <div className="relative h-20 w-20 overflow-hidden rounded-xl border-2 border-slate-200 bg-slate-100 shadow-xs">
                    <img
                      id="review-profile-photo"
                      src={publicApplicationService.getPhotoUrl(token || '', personal?.profile_photo_path)}
                      alt="Candidate selfie"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        // Fallback placeholder if image load fails
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div className="h-20 w-20 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">
                    No Photo
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECTION 2: ADDRESS & LOCATION                                 */}
        {/* ============================================================== */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-indigo-50/70 to-slate-50/40 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/20">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {t.review.sections.address}
                </h2>
                <p className="text-[10px] text-slate-400 font-medium">Step 2 Details</p>
              </div>
            </div>
            <button
              type="button"
              id="edit-step-2-btn"
              onClick={() => navigate(`/apply/${token}/step-2?from=review`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition-colors shadow-2xs active:scale-95"
            >
              <Edit2 className="h-3 w-3" />
              {t.review.buttons.edit}
            </button>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.review.fields.present_address}
              </div>
              <div id="review-present-address" className="text-sm text-slate-900 pt-0.5 leading-relaxed font-medium">
                {address?.present_address || '—'}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.review.fields.current_pincode}
              </div>
              <div id="review-pincode" className="text-sm font-mono font-bold text-indigo-900 pt-0.5">
                {address?.current_pincode || '—'}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.review.fields.city} / {t.review.fields.state}
              </div>
              <div id="review-city-state" className="text-sm font-semibold text-slate-900 pt-0.5">
                {address?.city && address?.state
                  ? `${address.city}, ${address.state}`
                  : address?.city || address?.state || '—'}
              </div>
            </div>

            <div className="sm:col-span-2">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.review.fields.permanent_address}
              </div>
              <div id="review-permanent-address" className="text-sm text-slate-900 pt-0.5 leading-relaxed">
                {address?.permanent_same_as_present
                  ? `${address?.present_address || '—'} (Same as Present)`
                  : address?.permanent_address || '—'}
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECTION 3: DOCUMENT READINESS                                 */}
        {/* ============================================================== */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-50/70 to-slate-50/40 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-500/20">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {t.review.sections.documents}
                </h2>
                <p className="text-[10px] text-slate-400 font-medium">Step 3 Details</p>
              </div>
            </div>
            <button
              type="button"
              id="edit-step-3-btn"
              onClick={() => navigate(`/apply/${token}/step-3?from=review`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors shadow-2xs active:scale-95"
            >
              <Edit2 className="h-3 w-3" />
              {t.review.buttons.edit}
            </button>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.review.fields.pan_card}
              </div>
              <div id="review-pan-answer" className="pt-2 flex items-center gap-2">
                {docReadiness?.has_pan_card === true && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-3 py-1 text-xs font-bold shadow-xs">
                    <Check className="h-3.5 w-3.5" /> {t.step3.options.yes}
                  </span>
                )}
                {docReadiness?.has_pan_card === false && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200 text-slate-700 px-3 py-1 text-xs font-bold">
                    {t.step3.options.no}
                  </span>
                )}
                {docReadiness?.has_pan_card === null && (
                  <span className="text-xs text-amber-700 font-semibold italic">
                    Not Answered
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {t.review.fields.bank_account}
              </div>
              <div id="review-bank-answer" className="pt-2 flex items-center gap-2">
                {docReadiness?.has_active_bank_account === true && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-3 py-1 text-xs font-bold shadow-xs">
                    <Check className="h-3.5 w-3.5" /> {t.step3.options.yes}
                  </span>
                )}
                {docReadiness?.has_active_bank_account === false && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200 text-slate-700 px-3 py-1 text-xs font-bold">
                    {t.step3.options.no}
                  </span>
                )}
                {docReadiness?.has_active_bank_account === null && (
                  <span className="text-xs text-amber-700 font-semibold italic">
                    Not Answered
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECTION 4: JOB PREFERENCES                                    */}
        {/* ============================================================== */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-violet-50/70 to-slate-50/40 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm shadow-violet-500/20">
                <Briefcase className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {t.review.sections.job_preferences}
                </h2>
                <p className="text-[10px] text-slate-400 font-medium">Step 4 Details</p>
              </div>
            </div>
            <button
              type="button"
              id="edit-step-4-btn"
              onClick={() => navigate(`/apply/${token}/step-4?from=review`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-50 transition-colors shadow-2xs active:scale-95"
            >
              <Edit2 className="h-3 w-3" />
              {t.review.buttons.edit}
            </button>
          </div>

          <div className="p-5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider pb-2.5">
              {t.review.fields.selected_roles}
            </div>
            <div id="review-job-roles-list" className="flex flex-wrap gap-2.5">
              {jobPreferences.length > 0 ? (
                jobPreferences.map((role) => {
                  const label =
                    t.step4.roles[role as keyof typeof t.step4.roles] || role;
                  return (
                    <span
                      key={role}
                      className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-1.5 text-xs font-bold text-violet-900 shadow-2xs"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-600"></span>
                      {label}
                    </span>
                  );
                })
              ) : (
                <span className="text-xs text-amber-700 font-semibold italic">
                  No roles selected
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* ACTION FOOTER: SUBMIT BUTTON                                  */}
        {/* ============================================================== */}
        <div className="sticky bottom-4 z-10 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md ring-1 ring-slate-900/5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              to={`/apply/${token}/step-4`}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.review.buttons.back}
            </Link>

            <button
              type="button"
              id="submit-application-btn"
              disabled={submitMutation.isPending}
              onClick={handleFormSubmit}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600 active:scale-[0.98] text-white px-7 py-3.5 text-sm font-black shadow-lg shadow-emerald-600/30 hover:shadow-xl hover:shadow-emerald-600/40 transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.review.buttons.submitting}</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>{t.review.buttons.submit}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ApplicationReviewPlaceholder = ApplicationReview;
export default ApplicationReview;
