import React, { useState } from 'react';
import {
  X,
  Link2,
  Loader2,
  Check,
  Copy,
  Users,
  UserCheck,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  Mail,
  Plus,
  QrCode,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { applicationService } from '@/services/applicationService';
import type { ApplicationLinkItem } from '@/types';
import { getFullLinkUrl, usePublicBaseUrl } from '@/utils/urlHelper';

interface CreateLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdLink: ApplicationLinkItem) => void;
  onOpenShare?: (link: ApplicationLinkItem, mode: 'whatsapp' | 'email') => void;
}

export const CreateLinkModal: React.FC<CreateLinkModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onOpenShare,
}) => {
  usePublicBaseUrl();
  const [step, setStep] = useState<'details' | 'link' | 'qr'>('details');
  const [stepHistory, setStepHistory] = useState<('details' | 'link' | 'qr')[]>([]);
  const [title, setTitle] = useState('');
  const [isMultiUse, setIsMultiUse] = useState(true);
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [isCreatingQR, setIsCreatingQR] = useState(false);
  const [createMode, setCreateMode] = useState<'link' | 'qr'>('link');
  const [error, setError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<ApplicationLinkItem | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const goToStep = (nextStep: 'details' | 'link' | 'qr') => {
    if (nextStep === step) return;
    setStepHistory((prev) => [...prev, step]);
    setStep(nextStep);
    if (nextStep === 'link' || nextStep === 'qr') {
      setCreateMode(nextStep);
    }
  };

  const handleBack = () => {
    setError(null);
    if (stepHistory.length > 0) {
      const nextHistory = [...stepHistory];
      const prevStep = nextHistory.pop()!;
      setStepHistory(nextHistory);
      setStep(prevStep);
      if (prevStep === 'link' || prevStep === 'qr') {
        setCreateMode(prevStep);
      }
    } else {
      setStep('details');
    }
  };

  const handleResetForNewCreation = () => {
    setCreatedLink(null);
    setTitle('');
    setIsMultiUse(true);
    setError(null);
    setStepHistory([]);
    setStep('details');
    setCreateMode('link');
  };

  const handleResetAndClose = () => {
    setTitle('');
    setIsMultiUse(true);
    setIsCreatingLink(false);
    setIsCreatingQR(false);
    setCreateMode('link');
    setError(null);
    setCreatedLink(null);
    setCopied(false);
    setStep('details');
    setStepHistory([]);
    onClose();
  };

  const handleCreate = async (mode: 'link' | 'qr') => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Campaign Title is required.');
      return;
    }

    setError(null);

    // If we already generated a link in this session with the same title and usage type, reuse it
    if (
      createdLink &&
      createdLink.title?.trim().toLowerCase() === trimmedTitle.toLowerCase() &&
      createdLink.is_multi_use === isMultiUse
    ) {
      goToStep(mode);
      return;
    }

    if (mode === 'link') {
      setIsCreatingLink(true);
    } else {
      setIsCreatingQR(true);
    }

    try {
      const result = await applicationService.createLink({
        title: trimmedTitle,
        is_multi_use: isMultiUse,
      });

      setCreatedLink(result);
      goToStep(mode);
      onSuccess(result);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to create application link. Please check your network and try again.'
      );
    } finally {
      setIsCreatingLink(false);
      setIsCreatingQR(false);
    }
  };

  const handleCopy = () => {
    if (!createdLink) return;
    const url = getFullLinkUrl(createdLink.token);
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={handleResetAndClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              {step === 'qr' ? (
                <QrCode className="h-5 w-5" />
              ) : (
                <Link2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {step === 'qr'
                  ? 'Campaign QR Code Generated'
                  : step === 'link'
                    ? 'Application Link Created'
                    : 'Create Application Link'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {step === 'qr'
                  ? 'Your smartphone QR code is ready for distribution and physical print materials.'
                  : step === 'link'
                    ? 'Your secure candidate onboarding URL has been generated.'
                    : 'Configure a dedicated link or QR code for your recruitment campaign.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form State vs Success State */}
        {step === 'details' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreate('link');
            }}
            className="space-y-4"
          >
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-start gap-2.5 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Campaign Title (Mandatory) */}
            <div>
              <label htmlFor="link-title" className="block text-xs font-bold text-slate-700 mb-1.5">
                Campaign Title / Drive Purpose <span className="text-red-500 font-bold">*</span>
              </label>
              <input
                id="link-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Q4 Security Guard Drive, Chennai Facility"
                className={`w-full rounded-xl border ${error ? 'border-red-400 bg-red-50/20' : 'border-slate-300 bg-white'
                  } px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden transition-colors`}
              />
            </div>

            {/* Link Type (Multi-use vs Single-use) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Link Usage Policy
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsMultiUse(true)}
                  className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all cursor-pointer ${isMultiUse
                    ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Users className={`h-4 w-4 ${isMultiUse ? 'text-indigo-600' : 'text-slate-500'}`} />
                    <span className="text-xs font-bold text-slate-900">Multi-Candidate</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-tight">
                    Reusable QR/link for group drives. Creates unique sessions per candidate.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setIsMultiUse(false)}
                  className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all cursor-pointer ${!isMultiUse
                    ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <UserCheck className={`h-4 w-4 ${!isMultiUse ? 'text-indigo-600' : 'text-slate-500'}`} />
                    <span className="text-xs font-bold text-slate-900">Single Candidate</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-tight">
                    Dedicated link for one individual. Locks after completion.
                  </p>
                </button>
              </div>
            </div>

            {/* Action Buttons: Cancel, Create Link, Create QR */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-200/80">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="h-auto min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all duration-200 cursor-pointer text-center"
              >
                Cancel
              </button>
              <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleCreate('link')}
                  disabled={isCreatingLink || isCreatingQR}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 px-4 py-2.5 min-h-[42px] text-xs font-bold text-white shadow-xs hover:shadow-sm active:scale-98 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                >
                  {isCreatingLink ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4 shrink-0" />
                      <span>Create Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleCreate('qr')}
                  disabled={isCreatingLink || isCreatingQR}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 px-4 py-2.5 min-h-[42px] text-xs font-bold text-white shadow-xs hover:shadow-sm active:scale-98 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                >
                  {isCreatingQR ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4 shrink-0" />
                      <span>Create QR</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        ) : createdLink ? (
          /* Success State View */
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold">
                  ✓
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-900">
                    {createdLink.title || `Application Link #${createdLink.id}`}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-mono">
                    Token: {createdLink.token}
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                {createdLink.is_multi_use ? 'Multi-Use' : 'Single-Use'}
              </span>
            </div>

            {/* QR Preview Card */}
            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="rounded-lg bg-white p-2.5 shadow-xs border border-slate-200 shrink-0 flex flex-col items-center">
                <QRCodeSVG
                  id="created-qr-svg-comp"
                  value={getFullLinkUrl(createdLink.token)}
                  size={160}
                  level="M"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  className="h-auto w-[160px]"
                />
              </div>
              <div className="flex-1 w-full space-y-2">
                <label className="block text-[11px] font-bold text-slate-700">
                  {createMode === 'qr' ? 'Campaign Application URL' : 'Public Candidate URL'}
                </label>
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white p-1.5 shadow-2xs">
                  <input
                    type="text"
                    readOnly
                    value={getFullLinkUrl(createdLink.token)}
                    className="w-full bg-transparent font-mono text-[11px] text-slate-800 outline-hidden select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="shrink-0 inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-500 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {/* Quick Share Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {createMode === 'qr' ? (
                    <button
                      type="button"
                      onClick={() => goToStep('link')}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                    >
                      <Link2 className="h-3 w-3 text-blue-600" />
                      <span>View Direct Link</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => goToStep('qr')}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      <QrCode className="h-3 w-3 text-indigo-600" />
                      <span>View QR Code</span>
                    </button>
                  )}
                  {onOpenShare && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const link = createdLink;
                          handleResetAndClose();
                          onOpenShare(link, 'whatsapp');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3 text-emerald-600" />
                        <span>WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const link = createdLink;
                          handleResetAndClose();
                          onOpenShare(link, 'email');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <Mail className="h-3 w-3 text-blue-600" />
                        <span>Email</span>
                      </button>
                    </>
                  )}
                  <a
                    href={getFullLinkUrl(createdLink.token)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <ExternalLink className="h-3 w-3 text-slate-500" />
                    <span>Preview</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Modal Actions: Back & Create */}
            <div className="flex items-center justify-between gap-3 pt-3 mt-2 border-t border-slate-200/80">
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[42px] min-w-[110px] px-5 py-2.5 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs sm:text-sm font-semibold shadow-2xs hover:shadow-xs transition-all duration-200 cursor-pointer text-center"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleResetForNewCreation}
                className="min-h-[42px] min-w-[120px] px-6 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-xs sm:text-sm font-semibold text-white shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/35 transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Create</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
