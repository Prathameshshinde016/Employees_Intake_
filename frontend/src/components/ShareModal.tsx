import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  Mail,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { templateService } from '@/services/templateService';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url: string;
  initialMode?: 'whatsapp' | 'email';
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  title,
  url,
  initialMode = 'whatsapp',
}) => {
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'email'>(initialMode);

  // Retrieve templates dynamically from templateService
  const defaultWaTemplate = templateService.getDefaultTemplate('whatsapp');
  const defaultEmailTemplate = templateService.getDefaultTemplate('email');

  const defaultWhatsAppMessage = templateService.renderText(defaultWaTemplate.body, {
    candidate_name: 'Candidate',
    drive_title: title || 'Candidate Intake',
    candidate_url: url,
  });

  const defaultEmailSubject = templateService.renderText(
    defaultEmailTemplate.subject || 'Official Employee Intake Application: {{drive_title}}',
    {
      candidate_name: 'Candidate',
      drive_title: title || 'Candidate Intake',
      candidate_url: url,
    }
  );

  const defaultEmailBody = templateService.renderText(defaultEmailTemplate.body, {
    candidate_name: 'Candidate',
    drive_title: title || 'Candidate Intake',
    candidate_url: url,
  });

  const [whatsappText, setWhatsappText] = useState(defaultWhatsAppMessage);
  const [emailSubject, setEmailSubject] = useState(defaultEmailSubject);
  const [emailBody, setEmailBody] = useState(defaultEmailBody);

  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Sync when url or title changes
  useEffect(() => {
    setWhatsappText(defaultWhatsAppMessage);
    setEmailSubject(defaultEmailSubject);
    setEmailBody(defaultEmailBody);
    setActiveTab(initialMode);
  }, [url, title, initialMode]);

  if (!isOpen) return null;

  const handleCopyWhatsApp = () => {
    navigator.clipboard.writeText(whatsappText);
    setCopiedWhatsApp(true);
    setTimeout(() => setCopiedWhatsApp(false), 2000);
  };

  const handleCopyEmail = () => {
    const fullEmail = `Subject: ${emailSubject}\n\n${emailBody}`;
    navigator.clipboard.writeText(fullEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSendWhatsApp = () => {
    const encoded = encodeURIComponent(whatsappText);
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  const handleOpenGmail = () => {
    const su = encodeURIComponent(emailSubject);
    const body = encodeURIComponent(emailBody);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=&su=${su}&body=${body}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h3 id="share-modal-title" className="text-base font-bold text-slate-900">
                Customize &amp; Share Application Link
              </h3>
              <p className="text-xs text-slate-500 truncate max-w-[320px]">
                {title || 'Share Link'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('whatsapp')}
            className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${activeTab === 'whatsapp'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>WhatsApp Message</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('email')}
            className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${activeTab === 'email'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Email Invitation</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {activeTab === 'whatsapp' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                  Edit WhatsApp Text Before Sending:
                </span>
                <span className="text-[11px] font-normal text-slate-600">
                  You can edit every detail below
                </span>
              </div>
              <textarea
                value={whatsappText}
                onChange={(e) => setWhatsappText(e.target.value)}
                rows={9}
                className="w-full rounded-xl border border-emerald-300 bg-emerald-50/20 p-3 text-xs font-mono text-slate-800 leading-relaxed focus:border-emerald-500 focus:bg-white focus:outline-hidden"
              />
              <p className="text-[11px] text-slate-500">
                Tip: Tapping &quot;Open WhatsApp&quot; will open WhatsApp Web or your phone app with this exact edited message loaded.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Subject Line (Editable):
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/20 p-2.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Body (Editable):
                </label>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  rows={8}
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/20 p-3 text-xs font-mono text-slate-800 leading-relaxed focus:border-blue-500 focus:bg-white focus:outline-hidden"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Choose below whether to open Gmail in your browser or copy the formatted email text.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          {activeTab === 'whatsapp' ? (
            <>
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {copiedWhatsApp ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedWhatsApp ? 'Copied to Clipboard!' : 'Copy WhatsApp Text'}</span>
              </button>

              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Open WhatsApp &amp; Send</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {copiedEmail ? <Check className="h-3.5 w-3.5 text-blue-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedEmail ? 'Copied Content!' : 'Copy Email Text'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenGmail}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-500 transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Open in Gmail</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
