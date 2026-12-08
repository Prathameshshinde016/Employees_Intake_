import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Link2,
  CheckCircle2,
  AlertCircle,
  Check,
  X,
  FileText,
} from 'lucide-react';
import { applicationService } from '@/services/applicationService';
import { publicApplicationService } from '@/services/publicApplicationService';
import type { CandidateFullDetailResponse } from '@/types';
import {
  Button,
  StatusBadge,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  EmptyState,
} from '@/components/ui';

const formatJobRole = (role: string): string => {
  if (!role) return '';
  return role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

const calculateAge = (dobString: string | null | undefined): number | null => {
  if (!dobString) return null;
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) return null;
  const diffMs = Date.now() - dob.getTime();
  const ageDate = new Date(diffMs);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
};

const getInitials = (name: string | null | undefined): string => {
  if (!name || !name.trim()) {
    return '—';
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const formatLanguage = (code: string | null | undefined): string => {
  if (!code) return '—';
  const map: Record<string, string> = {
    en: 'English (EN)',
    hi: 'Hindi (हिंदी)',
    ta: 'Tamil (தமிழ்)',
    te: 'Telugu (తెలుగు)',
    bn: 'Bengali (বাংলা)',
    mr: 'Marathi (मराठी)',
    gu: 'Gujarati (ગુજરાતી)',
    kn: 'Kannada (ಕನ್ನಡ)',
  };
  return map[code.toLowerCase()] || code.toUpperCase();
};

export const CandidateDossierPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const applicationId = Number(id);

  // Core Data State
  const [data, setData] = useState<CandidateFullDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  // Photo load state (fallback to initials on error)
  const [photoError, setPhotoError] = useState(false);
  const [useRemoteFallback, setUseRemoteFallback] = useState(false);

  const fetchDossier = useCallback(async () => {
    if (!applicationId || isNaN(applicationId)) {
      setIsNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsNotFound(false);
    setPhotoError(false);
    setUseRemoteFallback(false);

    try {
      const res = await applicationService.getCandidateFullDetail(applicationId);
      setData(res);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setIsNotFound(true);
      } else {
        setError(
          err?.response?.data?.detail ||
            err?.message ||
            'Failed to load candidate dossier. Please check connection and try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    fetchDossier();
  }, [fetchDossier]);

  // Derived properties
  const personal = data?.personal;
  const address = data?.address;
  const docs = data?.document_readiness;
  const age = calculateAge(personal?.date_of_birth);
  const candidateName = personal?.full_name || 'Name Not Provided';
  const initials = getInitials(personal?.full_name);

  // Photo URL via existing secure mechanism: GET /api/v1/public/applications/{token}/photo
  // Used strictly internally for the img tag; never logged, exposed as text, or stored.
  const photoUrl = useMemo(() => {
    if (!data?.link_token || !personal?.profile_photo_path || photoError) {
      return null;
    }
    if (useRemoteFallback) {
      return `https://onboarding.hktpl.com/api/v1/public/applications/${data.link_token}/photo`;
    }
    return publicApplicationService.getPhotoUrl(data.link_token);
  }, [data?.link_token, personal?.profile_photo_path, photoError, useRemoteFallback]);

  if (isNotFound) {
    return (
      <div className="w-full max-w-[1600px] mx-auto px-6 py-12">
        <EmptyState
          title="Candidate Dossier Not Found"
          description="The requested candidate application record does not exist or may have been deleted."
          action={
            <Button
              variant="primary"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/candidates')}
            >
              Back to Candidates Directory
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* 1. TOP BREADCRUMBS & NAVIGATION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowLeft className="h-3.5 w-3.5" />}
            onClick={() => navigate('/candidates')}
          >
            Back to Candidates
          </Button>

          <nav aria-label="Breadcrumb" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200 text-xs w-fit">
            <Link to="/" className="text-slate-500 hover:text-indigo-600 transition-colors font-medium">
              Operations
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <Link to="/candidates" className="text-slate-500 hover:text-indigo-600 transition-colors font-medium">
              Candidates
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="font-semibold text-slate-900">
              Candidate Dossier
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {data?.link_id && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Link2 className="h-3.5 w-3.5 text-indigo-600" />}
              onClick={() => navigate(`/links/${data.link_id}`)}
              title="Open recruitment drive command center"
            >
              <span className="hidden sm:inline">Drive:</span>{' '}
              <span className="truncate max-w-[140px]">
                {data.link_title || `Drive #${data.link_id}`}
              </span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={() => fetchDossier()}
            disabled={isLoading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 2. LOADING SKELETON */}
      {isLoading && (
        <div className="space-y-5 sm:space-y-6">
          <Card className="rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs bg-white">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-7 w-64 bg-slate-200 animate-pulse rounded-md" />
                <div className="h-4 w-48 bg-slate-100 animate-pulse rounded-md" />
              </div>
              <div className="h-6 w-24 bg-slate-200 animate-pulse rounded-full" />
            </div>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 shadow-xs bg-white overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200/80">
              <div className="h-6 w-80 bg-slate-200 animate-pulse rounded-md" />
              <div className="h-4 w-96 bg-slate-100 animate-pulse rounded-md mt-2" />
            </div>
            <div className="divide-y divide-slate-100">
              {Array.from({ length: 14 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between py-4 px-5 sm:px-6 ${
                    i % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'
                  }`}
                >
                  <div className="h-4 w-36 bg-slate-100 animate-pulse rounded-md" />
                  <div className="h-4 w-60 bg-slate-200 animate-pulse rounded-md" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 3. ERROR BANNER */}
      {error && !isLoading && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => fetchDossier()}>
            Retry
          </Button>
        </div>
      )}

      {/* 4. DOSSIER CONTENT */}
      {!isLoading && data && (
        <div className="space-y-5 sm:space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-indigo-700 text-white font-heading font-extrabold text-lg flex items-center justify-center shadow-md shadow-indigo-600/20 shrink-0 select-none">
                {initials}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-heading font-extrabold text-slate-900 tracking-tight">
                    {candidateName}
                  </h1>
                  <StatusBadge status={data.status} />
                  <span className="font-mono text-xs text-slate-600 bg-slate-100/90 px-2.5 py-0.5 rounded-md border border-slate-200/80 font-semibold">
                    {data.reference_number || `APP-#${applicationId}`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                  <span>Application ID: #{data.id}</span>
                  <span>•</span>
                  <span>
                    {data.submitted_at
                      ? `Submitted on ${new Date(data.submitted_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}`
                      : `Submitted on ${new Date(data.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span
                className="text-xs font-semibold px-3 py-1 rounded-full border shadow-2xs bg-emerald-50 text-emerald-800 border-emerald-200/80"
              >
                Completed (100%)
              </span>
            </div>
          </div>

          {/* COMBINED TABLE: Candidate Information & Verification Details */}
          <Card className="rounded-2xl border border-slate-200/80 shadow-xs bg-white overflow-hidden">
            <CardHeader className="p-5 sm:p-6 border-b border-slate-200/80 bg-white">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0 shadow-2xs">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg sm:text-xl font-heading font-extrabold text-slate-900 tracking-tight">
                    Candidate Information &amp; Verification Details
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Consolidated applicant identity, verified credentials, document readiness, address verification, and job preferences.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100/85 border-b border-slate-200/80">
                    <th className="py-3.5 px-5 sm:px-6 w-[32%] sm:w-[28%] md:w-[24%] min-w-[170px] font-bold text-slate-600 uppercase text-[11px] tracking-wider select-none">
                      FIELD
                    </th>
                    <th className="py-3.5 px-5 sm:px-6 w-[68%] sm:w-[72%] md:w-[76%] font-bold text-slate-600 uppercase text-[11px] tracking-wider select-none">
                      CANDIDATE DETAILS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {/* Row 1: Candidate Photo */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Candidate Photo
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      {photoUrl ? (
                        <div className="flex items-center gap-4">
                          <img
                            src={photoUrl}
                            alt={candidateName}
                            className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl object-cover border border-slate-200/90 shadow-2xs ring-2 ring-blue-50 bg-slate-50 shrink-0"
                            onError={() => {
                              if (!useRemoteFallback) {
                                setUseRemoteFallback(true);
                              } else {
                                setPhotoError(true);
                              }
                            }}
                          />
                          <div className="space-y-0.5 text-xs">
                            <span className="font-semibold text-slate-900 block">Actual Candidate Photo</span>
                            <span className="text-slate-500 block text-[11px]">Uploaded during applicant onboarding</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-4">
                          <div
                            className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl bg-gradient-to-b from-slate-50 to-slate-100 border border-slate-200/90 text-slate-700 font-heading font-extrabold text-xl flex items-center justify-center shadow-2xs ring-2 ring-slate-100 select-none shrink-0"
                            title={candidateName}
                          >
                            <span>{initials}</span>
                          </div>
                          <span className="text-xs text-slate-500 font-medium">
                            {photoError ? 'Photo unavailable' : 'No photo uploaded'}
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>

                  {/* Row 2: Full Legal Name */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Full Legal Name
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-semibold text-slate-900 align-middle">
                      {personal?.full_name || '—'}
                    </td>
                  </tr>

                  {/* Row 3: Reference Number */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Reference Number
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      <span className="font-mono text-xs sm:text-sm font-bold text-slate-800 bg-slate-100/90 px-2.5 py-1 rounded-md border border-slate-200/80 inline-block shadow-2xs">
                        {data.reference_number || `APP-#${applicationId}`}
                      </span>
                    </td>
                  </tr>

                  {/* Row 4: Mobile Contact */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Mobile Contact
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-semibold text-slate-900 tabular-nums align-middle">
                      {personal?.mobile_number || '—'}
                    </td>
                  </tr>

                  {/* Row 5: Gender */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Gender
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-semibold text-slate-900 capitalize align-middle">
                      {personal?.gender || '—'}
                    </td>
                  </tr>

                  {/* Row 6: Date of Birth */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Date of Birth
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-semibold text-slate-900 align-middle">
                      {personal?.date_of_birth
                        ? `${personal.date_of_birth}${age !== null ? ` (${age} years)` : ''}`
                        : '—'}
                    </td>
                  </tr>

                  {/* Row 7: Application Language */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Application Language
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-semibold text-slate-900 align-middle">
                      {formatLanguage(data.selected_language)}
                    </td>
                  </tr>

                  {/* Row 8: Selfie Verification */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Selfie Verification
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      {personal?.selfie_verification_status === 'verified' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span>Verified</span>
                        </span>
                      ) : personal?.selfie_verification_status === 'failed' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 shadow-2xs">
                          <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                          <span>Not Verified (Review Required)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                          <span>Not Verified (Pending)</span>
                        </span>
                      )}
                    </td>
                  </tr>

                  {/* Row 9: PAN Card Availability */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      PAN Card Availability
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      {docs?.has_pan_card === true ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                          <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5] shrink-0" />
                          <span>Available</span>
                        </span>
                      ) : docs?.has_pan_card === false ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 shadow-2xs">
                          <X className="h-3.5 w-3.5 text-rose-600 stroke-[2.5] shrink-0" />
                          <span>Not Available</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                          <span>Not Indicated</span>
                        </span>
                      )}
                    </td>
                  </tr>

                  {/* Row 10: Bank Account Status */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Bank Account Status
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      {docs?.has_active_bank_account === true ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                          <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5] shrink-0" />
                          <span>Active</span>
                        </span>
                      ) : docs?.has_active_bank_account === false ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 shadow-2xs">
                          <X className="h-3.5 w-3.5 text-rose-600 stroke-[2.5] shrink-0" />
                          <span>Inactive / No Account</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                          <span>Not Indicated</span>
                        </span>
                      )}
                    </td>
                  </tr>

                  {/* Row 11: Present Address */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-top">
                      Present Address
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900 leading-relaxed break-words">
                          {address?.present_address || 'No street address specified'}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-normal">
                          <span>City: <strong className="font-medium text-slate-800">{address?.city || '—'}</strong></span>
                          <span>•</span>
                          <span>State: <strong className="font-medium text-slate-800">{address?.state || '—'}</strong></span>
                          <span>•</span>
                          <span>Pincode: <strong className="font-mono font-medium text-slate-800">{address?.current_pincode || '—'}</strong></span>
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* Row 12: Permanent Address */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-top">
                      Permanent Address
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900 leading-relaxed break-words flex flex-wrap items-center gap-2">
                          <span>
                            {address?.permanent_same_as_present
                              ? address?.present_address || 'Same as current residence'
                              : address?.permanent_address || 'No permanent address recorded'}
                          </span>
                          {address?.permanent_same_as_present && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 shadow-2xs">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              <span>Identical to Present</span>
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-normal">
                          <span>City: <strong className="font-medium text-slate-800">{address?.city || '—'}</strong></span>
                          <span>•</span>
                          <span>State: <strong className="font-medium text-slate-800">{address?.state || '—'}</strong></span>
                          {address?.permanent_same_as_present && (
                            <>
                              <span>•</span>
                              <span>Pincode: <strong className="font-mono font-medium text-slate-800">{address?.current_pincode || '—'}</strong></span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* Row 13: Address Verification */}
                  <tr className="bg-white hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-middle">
                      Address Verification
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      {address?.permanent_same_as_present ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span>Identical to Present</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs">
                          <span>Different (Distinct Permanent Domicile)</span>
                        </span>
                      )}
                    </td>
                  </tr>

                  {/* Row 14: Target Job Roles */}
                  <tr className="bg-slate-50/60 hover:bg-indigo-50/25 transition-colors">
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 font-medium text-slate-600 align-top">
                      Target Job Roles
                    </td>
                    <td className="py-3.5 px-5 sm:py-4 sm:px-6 align-middle">
                      {data.job_preferences && data.job_preferences.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {data.job_preferences.map((role) => (
                            <span
                              key={role}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs"
                            >
                              <span className="h-2 w-2 rounded-full bg-blue-600 ring-2 ring-blue-100" />
                              <span>{formatJobRole(role)}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-500 italic text-xs">No target job roles recorded</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default CandidateDossierPage;
