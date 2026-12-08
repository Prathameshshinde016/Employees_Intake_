import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Phone,
  Calendar,
  MapPin,
  FileCheck2,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { applicationService } from '@/services/applicationService';
import type { CandidateFullDetailResponse } from '@/types';

interface CandidateDetailModalProps {
  applicationId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  applicationId,
  isOpen,
  onClose,
}) => {
  const [data, setData] = useState<CandidateFullDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && applicationId) {
      setLoading(true);
      setError(null);
      applicationService
        .getCandidateFullDetail(applicationId)
        .then((res) => setData(res))
        .catch((err) => {
          setError(
            err?.response?.data?.detail ||
              err?.message ||
              'Failed to load applicant details.'
          );
        })
        .finally(() => setLoading(false));
    } else {
      setData(null);
      setError(null);
    }
  }, [isOpen, applicationId]);

  if (!isOpen) return null;

  const calculateAge = (dobString: string | null | undefined): number | null => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;
    const diffMs = Date.now() - dob.getTime();
    const ageDate = new Date(diffMs);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const personal = data?.personal;
  const address = data?.address;
  const docs = data?.document_readiness;
  const age = calculateAge(personal?.date_of_birth);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-3xl rounded-2xl bg-white p-5 sm:p-7 shadow-2xl border border-slate-100 max-h-[92vh] flex flex-col space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 font-bold text-lg border border-indigo-100">
              {personal?.full_name ? personal.full_name.charAt(0).toUpperCase() : <User className="h-6 w-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="candidate-detail-title" className="text-lg font-extrabold text-slate-900">
                  {personal?.full_name || 'Applicant Profile'}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    data?.status === 'submitted'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {data?.status === 'submitted' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {data?.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                {data?.reference_number && (
                  <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-bold">
                    Ref: {data.reference_number}
                  </span>
                )}
                {data?.link_title && (
                  <span>
                    Source Link: <strong>{data.link_title}</strong>
                  </span>
                )}
                {data?.submitted_at && (
                  <span>
                    Submitted: {new Date(data.submitted_at).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close applicant detail modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-xs text-slate-500 font-medium">Loading applicant information...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : data ? (
          <div className="flex-1 overflow-y-auto space-y-6 pr-1">
            {/* 1. Identity & Personal Info */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200/60 pb-2">
                <User className="h-4 w-4 text-indigo-600" />
                <span>1. Personal &amp; Identity Information</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1 text-xs">
                <div>
                  <span className="text-slate-600 block text-[11px] font-medium">Full Name</span>
                  <span className="font-bold text-slate-900 text-sm">{personal?.full_name || '—'}</span>
                </div>

                <div>
                  <span className="text-slate-600 block text-[11px] font-medium">Mobile Number</span>
                  <a
                    href={personal?.mobile_number ? `tel:${personal.mobile_number}` : undefined}
                    className="font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <Phone className="h-3 w-3" />
                    <span>{personal?.mobile_number || '—'}</span>
                  </a>
                </div>

                <div>
                  <span className="text-slate-600 block text-[11px] font-medium">Date of Birth &amp; Age</span>
                  <span className="font-bold text-slate-900 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-600" />
                    <span>{personal?.date_of_birth || '—'} {age ? `(${age} yrs)` : ''}</span>
                  </span>
                </div>

                <div>
                  <span className="text-slate-600 block text-[11px] font-medium">Gender</span>
                  <span className="font-bold text-slate-900 capitalize">{personal?.gender || '—'}</span>
                </div>

                <div>
                  <span className="text-slate-600 block text-[11px] font-medium">Language Selected</span>
                  <span className="font-bold text-slate-900 uppercase">{data.selected_language}</span>
                </div>

                <div>
                  <span className="text-slate-600 block text-[11px] font-medium">Verification Status</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span className="capitalize">{personal?.selfie_verification_status || 'Verified'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Address Details */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200/60 pb-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                <span>2. Address &amp; Location Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-600 block text-[11px] font-bold uppercase mb-1">Present Address</span>
                  <p className="font-medium text-slate-900 leading-relaxed">
                    {address?.present_address || '—'}
                  </p>
                  <div className="mt-2 text-[11px] text-slate-600 space-x-2">
                    <span>City: <strong>{address?.city || '—'}</strong></span>
                    <span>•</span>
                    <span>State: <strong>{address?.state || '—'}</strong></span>
                    <span>•</span>
                    <span>PIN: <strong>{address?.current_pincode || '—'}</strong></span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-600 block text-[11px] font-bold uppercase mb-1">
                    Permanent Address {address?.permanent_same_as_present ? '(Same as Present)' : ''}
                  </span>
                  <p className="font-medium text-slate-900 leading-relaxed">
                    {address?.permanent_same_as_present
                      ? address.present_address || '—'
                      : address?.permanent_address || '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Document Readiness & Job Roles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Document Readiness */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200/60 pb-2">
                  <FileCheck2 className="h-4 w-4 text-purple-600" />
                  <span>3. Document Readiness</span>
                </div>

                <div className="space-y-2.5 pt-1 text-xs">
                  <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-700 font-medium">PAN Card Availability</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                        docs?.has_pan_card
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {docs?.has_pan_card ? 'Yes / Available' : 'No'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-700 font-medium">Active Bank Account</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                        docs?.has_active_bank_account
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {docs?.has_active_bank_account ? 'Yes / Available' : 'No'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Job Preferences */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200/60 pb-2">
                  <Briefcase className="h-4 w-4 text-amber-600" />
                  <span>4. Job Roles Applied</span>
                </div>

                <div className="pt-1">
                  {data.job_preferences && data.job_preferences.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {data.job_preferences.map((role, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1 text-xs font-bold"
                        >
                          <Briefcase className="h-3 w-3 text-amber-600" />
                          <span>{role.replace(/_/g, ' ')}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 italic">No specific role selected.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
};
