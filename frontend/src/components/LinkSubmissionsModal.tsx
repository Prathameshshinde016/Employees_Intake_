import React, { useEffect, useState } from 'react';
import {
  X,
  Users,
  QrCode,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  ChevronRight,
  Loader2,
  AlertCircle,
  Phone,
  MapPin,
  Calendar,
} from 'lucide-react';
import { applicationService } from '@/services/applicationService';
import type {
  LinkSubmissionsResponse,
  ApplicationLinkItem,
  CandidateSubmissionSummary,
} from '@/types';
import { useFullLinkUrl } from '@/utils/urlHelper';

interface LinkSubmissionsModalProps {
  linkId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenQR: (link: ApplicationLinkItem) => void;
  onOpenShare: (link: ApplicationLinkItem) => void;
  onSelectCandidate: (applicationId: number) => void;
}

export const LinkSubmissionsModal: React.FC<LinkSubmissionsModalProps> = ({
  linkId,
  isOpen,
  onClose,
  onOpenQR,
  onOpenShare,
  onSelectCandidate,
}) => {
  const [data, setData] = useState<LinkSubmissionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && linkId) {
      setLoading(true);
      setError(null);
      applicationService
        .getLinkSubmissions(linkId)
        .then((res) => setData(res))
        .catch((err) => {
          setError(
            err?.response?.data?.detail ||
              err?.message ||
              'Failed to load applications for this link.'
          );
        })
        .finally(() => setLoading(false));
    } else {
      setData(null);
      setError(null);
    }
  }, [isOpen, linkId]);

  const link = data?.link;
  const liveLinkUrl = useFullLinkUrl(link?.token || '');
  const submissions = data?.submissions || [];

  if (!isOpen) return null;

  const handleCopy = () => {
    if (link) {
      navigator.clipboard.writeText(liveLinkUrl || link.application_link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-submissions-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white p-5 sm:p-7 shadow-2xl border border-slate-100 max-h-[92vh] flex flex-col space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-4 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 text-indigo-700 px-2 py-0.5 text-xs font-bold border border-indigo-200">
                <Users className="h-3 w-3" />
                Forms For This Link Only
              </span>
              <span className="text-xs text-slate-600 font-mono">ID #{link?.id}</span>
            </div>
            <h3 id="link-submissions-title" className="text-xl font-extrabold text-slate-900">
              {link?.title || 'Link Submissions'}
            </h3>
            <p className="text-xs text-slate-500 font-mono truncate max-w-md">
              {link ? liveLinkUrl : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {link && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenQR(link)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                  title="View Link QR Code"
                >
                  <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                  <span>QR Code</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenShare(link)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors shadow-2xs"
                  title="Share on WhatsApp or Email"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
                  title="Copy link"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Status & Summary Stats Bar */}
        {link && (
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center shrink-0">
            <div>
              <span className="block text-[11px] font-medium text-slate-600">Total Applicants</span>
              <span className="text-lg font-extrabold text-slate-900">{link.total_applicants}</span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-emerald-700">Completed &amp; Submitted</span>
              <span className="text-lg font-extrabold text-emerald-600">{link.total_submissions}</span>
            </div>
          </div>
        )}

        {/* Submissions List Container */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              <p className="text-xs text-slate-500 font-medium">Fetching forms submitted on this link...</p>
            </div>
          ) : error ? (
            <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : submissions.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-8 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Users className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-slate-800">
                No Applications Submitted on This Link Yet
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Share this link or its QR code with candidates. When candidates fill their forms, their information will appear right here!
              </p>
              {link && (
                <div className="pt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenShare(link)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors shadow-xs"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share via WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenQR(link)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <QrCode className="h-3.5 w-3.5 text-slate-600" />
                    <span>View QR Code</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                Submitted Forms ({submissions.length})
              </div>
              {submissions.map((sub: CandidateSubmissionSummary) => (
                <div
                  key={sub.id}
                  onClick={() => onSelectCandidate(sub.id)}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-slate-100 to-indigo-50 text-indigo-700 font-extrabold text-sm border border-slate-200">
                      {sub.full_name ? sub.full_name.charAt(0).toUpperCase() : '?'}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {sub.full_name || 'Name Not Provided'}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800"
                        >
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          {sub.status || 'submitted'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {sub.mobile_number && (
                          <span className="flex items-center gap-1 font-mono text-slate-700">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {sub.mobile_number}
                          </span>
                        )}
                        {(sub.city || sub.state) && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {[sub.city, sub.state].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {sub.submitted_at && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            {new Date(sub.submitted_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      {sub.job_roles && sub.job_roles.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {sub.job_roles.slice(0, 2).map((r, idx) => (
                            <span
                              key={idx}
                              className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                            >
                              {r.replace(/_/g, ' ')}
                            </span>
                          ))}
                          {sub.job_roles.length > 2 && (
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              +{sub.job_roles.length - 2} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    {sub.reference_number && (
                      <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                        {sub.reference_number}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                      <span>View Details</span>
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0">
          <p className="text-xs text-slate-600 font-medium">
            Showing only forms submitted using this specific link.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
