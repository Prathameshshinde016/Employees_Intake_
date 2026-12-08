import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Check,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Building2,
  Navigation,
  Home,
  Briefcase,
} from 'lucide-react';
import {
  publicApplicationService,
} from '@/services/publicApplicationService';
import {
  getCandidateFormData,
  saveCandidateFormData,
  validateStep1,
  validateStep2,
} from '@/utils/candidateFormStore';
import { getTranslations } from '@/i18n';
import { StepProgressBar } from '@/components/StepProgressBar';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

export const AddressDetailsForm: React.FC = () => {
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

  // Guard: Ensure Step 1 (Personal details) is fully completed before allowing Step 2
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
    }
  }, [token, application?.status, navigate]);

  // Form field state loaded from local candidate storage
  const storedData = getCandidateFormData(token || '');
  const [presentAddress, setPresentAddress] = useState<string>(storedData.address?.present_address || '');
  const [currentPincode, setCurrentPincode] = useState<string>(storedData.address?.current_pincode || '');
  const [city, setCity] = useState<string>(storedData.address?.city || '');
  const [state, setState] = useState<string>(storedData.address?.state || '');
  const [permanentSameAsPresent, setPermanentSameAsPresent] = useState<boolean>(
    storedData.address?.permanent_same_as_present !== undefined ? storedData.address.permanent_same_as_present : true
  );
  const [permanentAddress, setPermanentAddress] = useState<string>(storedData.address?.permanent_address || '');

  // Validation errors
  const [fieldErrors, setFieldErrors] = useState<{
    presentAddress?: string;
    currentPincode?: string;
    city?: string;
    state?: string;
    permanentAddress?: string;
  }>({});

  // Sync from server if submitted or if local is empty
  useEffect(() => {
    const current = getCandidateFormData(token || '');
    if (current.address) {
      if (current.address.present_address) setPresentAddress(current.address.present_address);
      if (current.address.current_pincode) setCurrentPincode(current.address.current_pincode);
      if (current.address.city) setCity(current.address.city);
      if (current.address.state) setState(current.address.state);
      if (current.address.permanent_same_as_present !== undefined) setPermanentSameAsPresent(current.address.permanent_same_as_present);
      if (current.address.permanent_address) setPermanentAddress(current.address.permanent_address);
    } else if (application?.address) {
      if (application.address.present_address) setPresentAddress(application.address.present_address);
      if (application.address.current_pincode) setCurrentPincode(application.address.current_pincode);
      if (application.address.city) setCity(application.address.city);
      if (application.address.state) setState(application.address.state);
      if (application.address.permanent_same_as_present !== undefined) setPermanentSameAsPresent(application.address.permanent_same_as_present);
      if (application.address.permanent_address) setPermanentAddress(application.address.permanent_address);
    }
  }, [application?.address, token]);

  // Persist address changes to candidate storage
  const persistAddressData = (updates: Partial<{
    present_address: string;
    current_pincode: string;
    city: string;
    state: string;
    permanent_same_as_present: boolean;
    permanent_address: string;
  }>) => {
    if (!token) return;
    const same = updates.permanent_same_as_present !== undefined ? updates.permanent_same_as_present : permanentSameAsPresent;
    const pres = updates.present_address !== undefined ? updates.present_address : presentAddress;
    const perm = same ? pres : (updates.permanent_address !== undefined ? updates.permanent_address : permanentAddress);

    saveCandidateFormData(token, {
      address: {
        present_address: pres,
        current_pincode: updates.current_pincode !== undefined ? updates.current_pincode : currentPincode,
        city: updates.city !== undefined ? updates.city : city,
        state: updates.state !== undefined ? updates.state : state,
        permanent_same_as_present: same,
        permanent_address: perm,
      },
    });
  };

  // Handle PIN code change (numeric filter, max 6 digits)
  const handlePincodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const numericOnly = rawVal.replace(/\D/g, '').slice(0, 6);
    setCurrentPincode(numericOnly);
    if (numericOnly.length === 6 && /^[1-9]\d{5}$/.test(numericOnly)) {
      setFieldErrors((prev) => ({ ...prev, currentPincode: undefined }));
    }
    persistAddressData({ current_pincode: numericOnly });
  };

  // Handle PIN code blur
  const handlePincodeBlur = () => {
    if (currentPincode && (currentPincode.length !== 6 || !/^[1-9]\d{5}$/.test(currentPincode))) {
      setFieldErrors((prev) => ({
        ...prev,
        currentPincode: 'PIN code must be a valid 6-digit Indian postal code (cannot start with 0)',
      }));
    } else if (currentPincode.length === 6) {
      setFieldErrors((prev) => ({ ...prev, currentPincode: undefined }));
    }
    persistAddressData({ current_pincode: currentPincode });
  };

  // Handle checkbox toggle for permanent address same as present
  const handleToggleSameAddress = () => {
    const nextVal = !permanentSameAsPresent;
    setPermanentSameAsPresent(nextVal);
    setFieldErrors((prev) => ({ ...prev, permanentAddress: undefined }));

    const updatedPermanent = nextVal ? presentAddress.trim() : permanentAddress.trim();
    persistAddressData({
      permanent_same_as_present: nextVal,
      permanent_address: updatedPermanent,
    });
  };

  // Continue to Step 3
  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const valResult = validateStep2({
      present_address: presentAddress,
      current_pincode: currentPincode,
      city: city,
      state: state,
      permanent_same_as_present: permanentSameAsPresent,
      permanent_address: permanentSameAsPresent ? presentAddress : permanentAddress,
    });

    if (!valResult.isValid) {
      setFieldErrors(valResult.errors);
      const firstKey = Object.keys(valResult.errors)[0];
      if (firstKey === 'presentAddress') document.getElementById('present-address-input')?.focus();
      else if (firstKey === 'currentPincode') document.getElementById('current-pincode-input')?.focus();
      else if (firstKey === 'city') document.getElementById('city-input')?.focus();
      else if (firstKey === 'state') document.getElementById('state-input')?.focus();
      else if (firstKey === 'permanentAddress') document.getElementById('permanent-address-input')?.focus();
      return;
    }

    const perm = permanentSameAsPresent ? presentAddress.trim() : permanentAddress.trim();
    persistAddressData({
      present_address: presentAddress.trim(),
      current_pincode: currentPincode.trim(),
      city: city.trim(),
      state: state.trim(),
      permanent_same_as_present: permanentSameAsPresent,
      permanent_address: perm,
    });

    try {
      setIsSaving(true);
      await publicApplicationService.updateAddress(token || '', {
        present_address: presentAddress.trim(),
        current_pincode: currentPincode.trim(),
        city: city.trim(),
        state: state.trim(),
        permanent_same_as_present: permanentSameAsPresent,
        permanent_address: perm,
      });

      await queryClient.invalidateQueries({ queryKey: ['public-application', token] });

      if (isFromReview) {
        navigate(`/apply/${token}/review`);
      } else {
        navigate(`/apply/${token}/step-3`);
      }
    } catch (err: any) {
      console.error('Failed to save Step 2 details:', err);
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : (detail?.message || 'Failed to save address details. Please check your connection and try again.');
      setServerError(String(msg));
    } finally {
      setIsSaving(false);
    }
  };

  // Loading state
  if (isAppLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <RefreshCw className="w-8 h-8 animate-spin text-primary-600" />
          <p className="text-sm font-medium">Loading application...</p>
        </div>
      </div>
    );
  }

  // Error state (404/403/410)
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
            to={isFromReview ? `/apply/${token}/review` : `/apply/${token}/step-1`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : t.step2.buttons.back}</span>
          </Link>
        </div>

        {/* Interactive Step Progress Tracker */}
        <StepProgressBar currentStep={2} />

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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-indigo-700 text-white shadow-md shadow-indigo-600/25 shrink-0">
              <MapPin className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 font-bold uppercase tracking-wider text-indigo-800 text-[10px] border border-indigo-200/60">
                  {t.step2.step_indicator}
                </span>
                <span className="text-[11px] font-mono text-slate-400 uppercase">
                  Lang: {selectedLanguage}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                {t.step2.title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {t.step2.subtitle}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleContinue} className="space-y-6">
            {/* FIELD 1: Present Address */}
            <div className="group rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700">
                    <MapPin className="h-3.5 w-3.5" />
                  </div>
                  <label
                    htmlFor="present-address-input"
                    className="text-sm font-bold text-slate-900"
                  >
                    {t.step2.fields.present_address.label} <span className="text-rose-500">*</span>
                  </label>
                  {presentAddress.trim().length >= 5 && !fieldErrors.presentAddress && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 shadow-2xs animate-in fade-in">
                      <Check className="h-2.5 w-2.5 stroke-[3]" /> Address OK
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-500 sm:text-right">
                  {t.step2.fields.present_address.help}
                </span>
              </div>
              <div className="relative mt-1">
                <textarea
                  id="present-address-input"
                  name="present_address"
                  rows={3}
                  value={presentAddress}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPresentAddress(val);
                    if (val.trim().length >= 5) {
                      setFieldErrors((prev) => ({ ...prev, presentAddress: undefined }));
                    }
                    persistAddressData({ present_address: val });
                  }}
                  placeholder={t.step2.fields.present_address.placeholder}
                  className={`w-full rounded-xl border p-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none shadow-2xs resize-none ${
                    fieldErrors.presentAddress
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : presentAddress.trim().length >= 5
                      ? 'border-emerald-300 bg-emerald-50/10 focus:border-indigo-500'
                      : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500'
                  }`}
                />
              </div>
              {fieldErrors.presentAddress && (
                <p id="present-address-error" className="text-xs font-semibold text-rose-600 mt-2 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {fieldErrors.presentAddress}
                </p>
              )}
            </div>

            {/* FIELD 2: Current PIN Code */}
            <div className="group rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700">
                    <Navigation className="h-3.5 w-3.5" />
                  </div>
                  <label
                    htmlFor="current-pincode-input"
                    className="text-sm font-bold text-slate-900"
                  >
                    {t.step2.fields.current_pincode.label} <span className="text-rose-500">*</span>
                  </label>
                  {currentPincode.length === 6 && /^[1-9]\d{5}$/.test(currentPincode) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 shadow-2xs animate-in fade-in">
                      <Check className="h-2.5 w-2.5 stroke-[3]" /> 6 Digits OK
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-500 sm:text-right">
                  {t.step2.fields.current_pincode.help}
                </span>
              </div>
              <div className="relative mt-1">
                <input
                  id="current-pincode-input"
                  name="current_pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={currentPincode}
                  onChange={handlePincodeChange}
                  onBlur={handlePincodeBlur}
                  placeholder={t.step2.fields.current_pincode.placeholder}
                  className={`w-full rounded-xl border px-4 py-3 pr-16 text-sm font-mono tracking-wider font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:font-normal transition-all focus:outline-none shadow-2xs ${
                    fieldErrors.currentPincode
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : currentPincode.length === 6
                      ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                      : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500'
                  }`}
                />
                <span
                  className={`absolute right-3.5 top-3 text-[11px] font-mono font-bold select-none px-2 py-0.5 rounded-md transition-colors ${
                    currentPincode.length === 6
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {currentPincode.length}/6
                </span>
              </div>
              {fieldErrors.currentPincode && (
                <p id="current-pincode-error" className="text-xs font-semibold text-rose-600 mt-2 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {fieldErrors.currentPincode}
                </p>
              )}
            </div>

            {/* FIELDS 3 & 4: City and State (Grouped in attractive container) */}
            <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center gap-2 pb-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700">
                  <Building2 className="h-3.5 w-3.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">City & State Region</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* City */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="city-input"
                    className="text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    {t.step2.fields.city.label} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="city-input"
                    name="city"
                    type="text"
                    value={city}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCity(val);
                      if (val.trim().length >= 2) {
                        setFieldErrors((prev) => ({ ...prev, city: undefined }));
                      }
                      persistAddressData({ city: val });
                    }}
                    placeholder={t.step2.fields.city.placeholder}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none shadow-2xs ${
                      fieldErrors.city
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500'
                    }`}
                  />
                  {fieldErrors.city && (
                    <p id="city-error" className="text-xs font-semibold text-rose-600 mt-1 flex items-center gap-1" role="alert">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {fieldErrors.city}
                    </p>
                  )}
                </div>

                {/* State */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="state-input"
                    className="text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    {t.step2.fields.state.label} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="state-input"
                    name="state"
                    type="text"
                    value={state}
                    onChange={(e) => {
                      const val = e.target.value;
                      setState(val);
                      if (val.trim().length >= 2) {
                        setFieldErrors((prev) => ({ ...prev, state: undefined }));
                      }
                      persistAddressData({ state: val });
                    }}
                    placeholder={t.step2.fields.state.placeholder}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none shadow-2xs ${
                      fieldErrors.state
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500'
                    }`}
                  />
                  {fieldErrors.state && (
                    <p id="state-error" className="text-xs font-semibold text-rose-600 mt-1 flex items-center gap-1" role="alert">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {fieldErrors.state}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* FIELD 5: Permanent Address Same As Present Checkbox */}
            <div className="pt-1">
              <button
                type="button"
                id="same-address-checkbox-btn"
                role="checkbox"
                aria-checked={permanentSameAsPresent}
                onClick={handleToggleSameAddress}
                className={`w-full flex items-start gap-3.5 p-4 rounded-2xl border transition-all text-left select-none cursor-pointer shadow-xs active:scale-[0.99] ${
                  permanentSameAsPresent
                    ? 'border-indigo-300 bg-gradient-to-r from-indigo-50 via-purple-50/30 to-indigo-50/60 ring-2 ring-indigo-500/20 shadow-md'
                    : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  {permanentSameAsPresent ? (
                    <div className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </div>
                  ) : (
                    <div className="w-5 h-5 rounded-md border-2 border-slate-300 bg-white" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <span className="text-sm font-bold text-slate-900 block">
                    {t.step2.fields.permanent_same_as_present.label}
                  </span>
                  <span className="text-xs text-slate-500 block leading-relaxed">
                    {t.step2.fields.permanent_same_as_present.help}
                  </span>
                </div>
              </button>
            </div>

            {/* FIELD 5b: Permanent Address Input (Displayed when NOT same as present) */}
            {!permanentSameAsPresent && (
              <div className="group rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700">
                      <Home className="h-3.5 w-3.5" />
                    </div>
                    <label
                      htmlFor="permanent-address-input"
                      className="text-sm font-bold text-slate-900"
                    >
                      {t.step2.fields.permanent_address.label} <span className="text-rose-500">*</span>
                    </label>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 sm:text-right">
                    {t.step2.fields.permanent_address.help}
                  </span>
                </div>
                <div className="relative mt-1">
                  <textarea
                    id="permanent-address-input"
                    name="permanent_address"
                    rows={3}
                    value={permanentAddress}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPermanentAddress(val);
                      if (val.trim().length >= 5) {
                        setFieldErrors((prev) => ({ ...prev, permanentAddress: undefined }));
                      }
                      persistAddressData({ permanent_address: val });
                    }}
                    placeholder={t.step2.fields.permanent_address.placeholder}
                    className={`w-full rounded-xl border p-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none shadow-2xs resize-none ${
                      fieldErrors.permanentAddress
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-300 bg-white hover:border-slate-400 focus:border-indigo-500'
                    }`}
                  />
                </div>
                {fieldErrors.permanentAddress && (
                  <p id="permanent-address-error" className="text-xs font-semibold text-rose-600 mt-2 flex items-center gap-1" role="alert">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    {fieldErrors.permanentAddress}
                  </p>
                )}
              </div>
            )}

            {/* Form Footer with Action Buttons */}
            {/* Server Save Error Alert */}
            {serverError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-center gap-2" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="submit"
                id="step-2-continue-btn"
                disabled={isSaving}
                className="w-full sm:w-auto order-1 sm:order-2 min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-700 hover:to-purple-800 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm px-7 py-3.5 shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/35 transition-all cursor-pointer"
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
                        : (t.step2.buttons.continue || 'Continue to Document Readiness')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <Link
                to={isFromReview ? `/apply/${token}/review` : `/apply/${token}/step-1`}
                className="w-full sm:w-auto order-2 sm:order-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : t.step2.buttons.back}</span>
              </Link>
            </div>
          </form>

          {/* Verification Badge */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>All fields are mandatory</span>
            </span>
            <span>Step 2 of 4</span>
          </div>
        </div>
      </div>
    </div>
  );
};
