import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  User,
  Calendar,
  Check,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Phone,
  Sparkles,
  Briefcase,
  Globe2,
} from 'lucide-react';
import type { Language } from '@/types';
import {
  publicApplicationService,
} from '@/services/publicApplicationService';
import {
  getCandidateFormData,
  saveCandidateFormData,
  validateStep1,
} from '@/utils/candidateFormStore';
import { getTranslations } from '@/i18n';
import { GenderSelector } from '@/components/personal/GenderSelector';
import { PhotoCaptureUpload } from '@/components/personal/PhotoCaptureUpload';
import { StepProgressBar } from '@/components/StepProgressBar';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ApplicationInactive } from '@/pages/ApplicationInactive';

export const PersonalIdentityForm: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const isFromReview = searchParams.get('from') === 'review';

  const [isSaving, setIsSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const storedData = getCandidateFormData(token || '');

  // Load public application details (language, token)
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

  const [selectedLanguage, setSelectedLanguage] = useState<Language>(
    (storedData.selected_language || application?.selected_language || 'en') as Language
  );

  useEffect(() => {
    if (application?.selected_language) {
      setSelectedLanguage(application.selected_language as Language);
    }
  }, [application?.selected_language]);

  const handleLanguageChange = (lang: Language) => {
    setSelectedLanguage(lang);
    if (token) {
      saveCandidateFormData(token, { selected_language: lang });
      publicApplicationService.updateLanguage(token, lang).catch(() => {});
    }
  };

  const t = getTranslations(selectedLanguage);

  // Initialize form field state from local candidate storage
  const [fullName, setFullName] = useState<string>(storedData.personal?.full_name || '');
  const [mobileNumber, setMobileNumber] = useState<string>(storedData.personal?.mobile_number || '');
  const [dateOfBirth, setDateOfBirth] = useState<string>(storedData.personal?.date_of_birth || '');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | null>((storedData.personal?.gender as 'male' | 'female' | 'other') || null);
  const [profilePhotoPath, setProfilePhotoPath] = useState<string | null>(storedData.personal?.profile_photo_path || null);

  // Validation errors
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    mobileNumber?: string;
    dateOfBirth?: string;
    gender?: string;
    profilePhoto?: string;
  }>({});

  // Session routing:
  // 1. If accessed via multi-use campaign token directly, resolve to a fresh candidate session
  // 2. If this individual candidate session was already submitted, redirect to its success page
  useEffect(() => {
    if (application?.is_multi_use && token) {
      publicApplicationService
        .resolveSession(token)
        .then((res) => {
          if (res.is_new_session && res.active_token !== token) {
            navigate(`/apply/${res.active_token}/step-1`, { replace: true });
          }
        })
        .catch(() => {});
    } else if (application?.status === 'submitted' && !application?.is_multi_use) {
      navigate(`/apply/${token}/success`, { replace: true });
    }
  }, [application?.is_multi_use, application?.status, navigate, token]);

  // Populate data if returning or if existing data in store
  useEffect(() => {
    const current = getCandidateFormData(token || '');
    if (current.personal) {
      if (current.personal.full_name) setFullName(current.personal.full_name);
      if (current.personal.mobile_number) setMobileNumber(current.personal.mobile_number);
      if (current.personal.date_of_birth) setDateOfBirth(current.personal.date_of_birth);
      if (current.personal.gender) setGender(current.personal.gender);
      if (current.personal.profile_photo_path) setProfilePhotoPath(current.personal.profile_photo_path);
    } else if (application?.personal) {
      if (application.personal.full_name) setFullName(application.personal.full_name);
      if (application.personal.mobile_number) setMobileNumber(application.personal.mobile_number);
      if (application.personal.date_of_birth) setDateOfBirth(String(application.personal.date_of_birth).split('T')[0]);
      if (application.personal.gender) setGender(application.personal.gender);
      if (application.personal.profile_photo_path) setProfilePhotoPath(application.personal.profile_photo_path);
    }
  }, [application?.personal, token]);

  // Helper to persist current personal details to candidateFormStore
  const persistPersonalData = (updates: Partial<{
    full_name: string;
    mobile_number: string;
    date_of_birth: string;
    gender: 'male' | 'female' | 'other' | null;
    profile_photo_path: string | null;
  }>) => {
    if (!token) return;
    saveCandidateFormData(token, {
      personal: {
        full_name: updates.full_name !== undefined ? updates.full_name : fullName,
        mobile_number: updates.mobile_number !== undefined ? updates.mobile_number : mobileNumber,
        date_of_birth: updates.date_of_birth !== undefined ? updates.date_of_birth : dateOfBirth,
        gender: (updates.gender !== undefined ? updates.gender : gender) || '',
        profile_photo_path: updates.profile_photo_path !== undefined ? updates.profile_photo_path : profilePhotoPath,
      },
    });
  };

  // Handle Full Name blur (trim and sync)
  const handleFullNameBlur = () => {
    const trimmed = fullName.trim();
    if (trimmed !== fullName) {
      setFullName(trimmed);
    }
    if (trimmed.length >= 2) {
      setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
    }
    persistPersonalData({ full_name: trimmed });
  };

  // Handle Mobile Number blur (normalize and sync)
  const handleMobileNumberBlur = () => {
    const digitsOnly = mobileNumber.replace(/\D/g, '').slice(0, 10);
    if (digitsOnly !== mobileNumber) {
      setMobileNumber(digitsOnly);
    }
    if (digitsOnly) {
      if (digitsOnly.length !== 10 || !/^[6-9]\d{9}$/.test(digitsOnly)) {
        setFieldErrors((prev) => ({
          ...prev,
          mobileNumber: 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9',
        }));
      } else {
        setFieldErrors((prev) => ({ ...prev, mobileNumber: undefined }));
      }
    }
    persistPersonalData({ mobile_number: digitsOnly });
  };

  // Calculate age helper
  const calculateAge = (dobString: string): number | null => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;

    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  // Handle Date of Birth change
  const handleDobChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDateOfBirth(val);
    setFieldErrors((prev) => ({ ...prev, dateOfBirth: undefined }));
    if (val) {
      const todayStr = new Date().toISOString().split('T')[0];
      if (val > todayStr) {
        setFieldErrors((prev) => ({ ...prev, dateOfBirth: t.step1.errors.dob_future }));
      } else {
        const age = calculateAge(val);
        if (age !== null && age < 18) {
          setFieldErrors((prev) => ({ ...prev, dateOfBirth: t.step1.errors.dob_underage }));
        } else if (age !== null && age > 65) {
          setFieldErrors((prev) => ({ ...prev, dateOfBirth: 'Candidate must be 65 years or younger' }));
        }
      }
    }
    persistPersonalData({ date_of_birth: val });
  };

  // Handle Gender selection
  const handleGenderChange = (val: 'male' | 'female' | 'other') => {
    setGender(val);
    setFieldErrors((prev) => ({ ...prev, gender: undefined }));
    persistPersonalData({ gender: val });
  };

  // Handle photo upload success
  const handlePhotoUploaded = (path: string) => {
    setProfilePhotoPath(path);
    setFieldErrors((prev) => ({ ...prev, profilePhoto: undefined }));
    persistPersonalData({ profile_photo_path: path });
  };

  // Handle photo removal
  const handlePhotoRemoved = () => {
    setProfilePhotoPath(null);
    persistPersonalData({ profile_photo_path: null });
  };

  // Continue to Step 2
  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const valResult = validateStep1({
      full_name: fullName,
      mobile_number: mobileNumber,
      date_of_birth: dateOfBirth,
      gender: gender || '',
      profile_photo_path: profilePhotoPath,
    });

    if (!valResult.isValid) {
      setFieldErrors(valResult.errors);
      const firstKey = Object.keys(valResult.errors)[0];
      if (firstKey === 'fullName') document.getElementById('full-name-input')?.focus();
      else if (firstKey === 'mobileNumber') document.getElementById('mobile-number-input')?.focus();
      else if (firstKey === 'dateOfBirth') document.getElementById('dob-input')?.focus();
      else if (firstKey === 'gender') document.getElementById('gender-male')?.focus();
      else if (firstKey === 'profilePhoto') {
        document.getElementById('photo-field-label')?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    persistPersonalData({
      full_name: fullName.trim(),
      mobile_number: mobileNumber.trim(),
      date_of_birth: dateOfBirth,
      gender: gender,
      profile_photo_path: profilePhotoPath,
    });

    try {
      setIsSaving(true);
      await publicApplicationService.updatePersonal(token || '', {
        full_name: fullName.trim(),
        mobile_number: mobileNumber.trim(),
        date_of_birth: dateOfBirth,
        gender: gender || null,
        profile_photo_path: profilePhotoPath || null,
      });

      await queryClient.invalidateQueries({ queryKey: ['public-application', token] });

      // Navigate to Review or Step 2
      if (isFromReview) {
        navigate(`/apply/${token}/review`);
      } else {
        navigate(`/apply/${token}/step-2`);
      }
    } catch (err: any) {
      console.error('Failed to save Step 1 details:', err);
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : (detail?.message || 'Failed to save personal identity details. Please check your connection and try again.');
      setServerError(String(msg));
    } finally {
      setIsSaving(false);
    }
  };

  // Max date for DOB picker (must be at least 18 years ago)
  const maxDateFor18Plus = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return d.toISOString().split('T')[0];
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
        <div className="mb-4 flex items-center justify-between gap-2">
          {isFromReview ? (
            <Link
              to={`/apply/${token}/review`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.review?.buttons?.back_to_review || 'Back to Review'}</span>
            </Link>
          ) : (
            <Link
              to={`/apply/${token}/language`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <Globe2 className="h-4 w-4 text-blue-600" />
              <span>Full Language Selector</span>
            </Link>
          )}

          {/* Quick Language Dropdown on Step 1 */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1.5 shadow-2xs">
            <Globe2 className="h-3.5 w-3.5 text-slate-500" />
            <select
              aria-label="Select language"
              value={selectedLanguage}
              onChange={(e) => handleLanguageChange(e.target.value as Language)}
              className="bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="bn">বাংলা (Bengali)</option>
              <option value="gu">ગુજરાતી (Gujarati)</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>
        </div>

        {/* Interactive Step Progress Tracker */}
        <StepProgressBar currentStep={1} />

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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/25 shrink-0">
              <User className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 font-bold uppercase tracking-wider text-blue-800 text-[10px] border border-blue-200/60">
                  {t.step1.step_indicator}
                </span>
                <span className="text-[11px] font-mono text-slate-400 uppercase">
                  Lang: {selectedLanguage}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                {t.step1.title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {t.step1.subtitle}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleContinue} className="space-y-6">
            {/* FIELD 1: Full Name */}
            <div className="group rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100/80 text-blue-700">
                    <User className="h-3.5 w-3.5" />
                  </div>
                  <label
                    htmlFor="full-name-input"
                    className="text-sm font-bold text-slate-900"
                  >
                    {t.step1.fields.full_name.label} <span className="text-rose-500">*</span>
                  </label>
                  {fullName.trim().length >= 2 && !fieldErrors.fullName && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 shadow-2xs animate-in fade-in">
                      <Check className="h-2.5 w-2.5 stroke-[3]" /> Name OK
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-500 sm:text-right">
                  {t.step1.fields.full_name.help}
                </span>
              </div>
              <div className="relative mt-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="full-name-input"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  maxLength={70}
                  value={fullName}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^[a-zA-Z\s.'-]*$/.test(val)) {
                      setFullName(val);
                      if (val.trim().length >= 2) {
                        setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                      }
                      persistPersonalData({ full_name: val });
                    }
                  }}
                  onBlur={handleFullNameBlur}
                  placeholder={t.step1.fields.full_name?.placeholder || "Full name as per Aadhaar"}
                  className={`w-full rounded-xl border pl-11 pr-4 py-3 text-sm text-slate-900 font-medium placeholder:text-slate-400 placeholder:font-normal transition-all focus:outline-none shadow-2xs ${
                    fieldErrors.fullName
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : fullName.trim().length >= 2
                      ? 'border-emerald-300 bg-emerald-50/15 focus:border-blue-500'
                      : 'border-slate-300 bg-white hover:border-slate-400 focus:border-blue-500'
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p id="full-name-error" className="text-xs font-semibold text-rose-600 mt-2 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            {/* FIELD 2: Mobile Number (Strict 10 Digits) */}
            <div className="group rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 focus-within:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
                    <Phone className="h-3.5 w-3.5" />
                  </div>
                  <label
                    htmlFor="mobile-number-input"
                    className="text-sm font-bold text-slate-900"
                  >
                    {t.step1.fields.mobile_number?.label || 'Mobile Number'} <span className="text-rose-500">*</span>
                  </label>
                  {mobileNumber.length === 10 && /^[6-9]\d{9}$/.test(mobileNumber) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 shadow-2xs animate-in fade-in">
                      <Check className="h-2.5 w-2.5 stroke-[3]" /> 10 Digits Verified
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-500 sm:text-right">
                  {t.step1.fields.mobile_number?.help || 'Primary 10-digit contact number'}
                </span>
              </div>
              <div className="relative mt-1">
                {/* Prefix badge */}
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-600 font-mono text-xs font-bold gap-1.5 select-none">
                  <span className="text-sm">🇮🇳</span>
                  <span>+91</span>
                  <span className="text-slate-300 font-normal">|</span>
                </div>
                <input
                  id="mobile-number-input"
                  name="mobile_number"
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="tel"
                  maxLength={10}
                  value={mobileNumber}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setMobileNumber(digits);
                    if (digits.length > 0 && !/^[6-9]/.test(digits)) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        mobileNumber: 'Mobile number must start with 6, 7, 8, or 9',
                      }));
                    } else if (digits.length > 0 && digits.length < 10) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        mobileNumber: `10 digits required (${digits.length}/10)`,
                      }));
                    } else {
                      setFieldErrors((prev) => ({ ...prev, mobileNumber: undefined }));
                    }
                    persistPersonalData({ mobile_number: digits });
                  }}
                  onBlur={handleMobileNumberBlur}
                  placeholder="98765 43210"
                  className={`w-full rounded-xl border pl-[82px] pr-16 py-3 text-sm text-slate-900 font-mono font-semibold tracking-wider placeholder:text-slate-400 placeholder:font-normal placeholder:tracking-normal transition-all focus:outline-none shadow-2xs ${
                    fieldErrors.mobileNumber
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : mobileNumber.length === 10
                      ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                      : 'border-slate-300 bg-white hover:border-slate-400 focus:border-blue-500'
                  }`}
                />
                <span
                  className={`absolute right-3 top-3 text-[11px] font-mono font-bold select-none px-2 py-0.5 rounded-md transition-colors ${
                    mobileNumber.length === 10
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {mobileNumber.length}/10
                </span>
              </div>
              {fieldErrors.mobileNumber && (
                <p id="mobile-number-error" className="text-xs font-semibold text-rose-600 mt-2 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {fieldErrors.mobileNumber}
                </p>
              )}
            </div>

            {/* FIELD 3: Date of Birth */}
            <div className="group rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700">
                    <Calendar className="h-3.5 w-3.5" />
                  </div>
                  <label
                    htmlFor="dob-input"
                    className="text-sm font-bold text-slate-900"
                  >
                    {t.step1.fields.date_of_birth?.label || 'Date of Birth'} <span className="text-rose-500">*</span>
                  </label>
                </div>
                <span className="text-[11px] font-medium text-slate-500 sm:text-right">
                  {t.step1.fields.date_of_birth?.help || 'Minimum 18 years old'}
                </span>
              </div>
              <div className="relative mt-1 rounded-xl overflow-hidden">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-600 transition-colors z-10">
                  <Calendar className="h-4 w-4" />
                </div>
                {!dateOfBirth && (
                  <span className="pointer-events-none absolute left-11 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-normal select-none z-10">
                    {t.step1.fields.date_of_birth?.placeholder || 'DD-MM-YYYY'}
                  </span>
                )}
                <input
                  id="dob-input"
                  name="date_of_birth"
                  type="date"
                  max={maxDateFor18Plus()}
                  value={dateOfBirth}
                  onChange={handleDobChange}
                  className={`w-full rounded-xl border pl-11 pr-4 py-3 text-sm text-slate-900 font-medium transition-all focus:outline-none shadow-2xs min-h-[48px] bg-white ${
                    dateOfBirth ? 'has-value' : ''
                  } ${
                    fieldErrors.dateOfBirth
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-300 hover:border-slate-400 focus:border-indigo-500'
                  }`}
                />
              </div>

              {/* Real-time Age Feedback Pill */}
              {dateOfBirth && calculateAge(dateOfBirth) !== null && calculateAge(dateOfBirth)! >= 18 && (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl shadow-2xs mt-3 animate-in fade-in">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{calculateAge(dateOfBirth)} Years Old • Eligible Candidate</span>
                </div>
              )}

              {fieldErrors.dateOfBirth && (
                <p id="dob-error" className="text-xs font-semibold text-rose-600 mt-2 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {fieldErrors.dateOfBirth}
                </p>
              )}
            </div>

            {/* FIELD 4: Gender */}
            <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300">
              <GenderSelector
                value={gender}
                onChange={handleGenderChange}
                error={fieldErrors.gender}
                labels={t.step1.fields.gender}
              />
            </div>

            {/* FIELD 5: Profile Photo / Live Selfie */}
            <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 via-white to-slate-50/40 p-4 sm:p-5 shadow-xs transition-all hover:border-slate-300">
              <ErrorBoundary
                fallbackTitle="Photo upload issue"
                fallbackMessage="Could not load the photo capture component. Your candidate details are safe. Click retry below to reload this section."
              >
                <PhotoCaptureUpload
                  token={token || ''}
                  currentPhotoPath={profilePhotoPath}
                  onPhotoUploaded={handlePhotoUploaded}
                  onPhotoRemoved={handlePhotoRemoved}
                  uploadFn={(file) => publicApplicationService.uploadPhoto(token || '', file)}
                  labels={t.step1.fields.profile_photo}
                  errors={t.step1.errors}
                  fieldError={fieldErrors.profilePhoto}
                />
              </ErrorBoundary>
            </div>

            {/* Server Save Error Alert */}
            {serverError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-center gap-2" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            {/* Form Footer with Action Buttons */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="submit"
                id="step-1-continue-btn"
                disabled={isSaving}
                className="w-full sm:w-auto order-1 sm:order-2 min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm px-7 py-3.5 shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/35 transition-all cursor-pointer"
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
                        : (t.step1.buttons.continue || 'Continue to Address Details')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <Link
                to={isFromReview ? `/apply/${token}/review` : `/apply/${token}`}
                className="w-full sm:w-auto order-2 sm:order-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isFromReview ? (t.review?.buttons?.back_to_review || 'Back to Review') : 'Change Language'}</span>
              </Link>
            </div>
          </form>

          {/* Verification Badge */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>All fields are mandatory</span>
            </span>
            <span>Step 1 of 4</span>
          </div>
        </div>
      </div>
    </div>
  );
};
