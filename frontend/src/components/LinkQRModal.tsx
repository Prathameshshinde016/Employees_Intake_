import React, { useState } from 'react';
import {
  X,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  MessageSquare,
  Mail,
  ShieldCheck,
  Download,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { ApplicationLinkItem } from '@/types';
import { useFullLinkUrl } from '@/utils/urlHelper';

interface LinkQRModalProps {
  link: ApplicationLinkItem | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenShare?: (link: ApplicationLinkItem, mode: 'whatsapp' | 'email') => void;
}

export const LinkQRModal: React.FC<LinkQRModalProps> = ({
  link,
  isOpen,
  onClose,
  onOpenShare,
}) => {
  const [copied, setCopied] = useState(false);
  const url = useFullLinkUrl(link?.token || '');

  if (!isOpen || !link) return null;

  const title = link.title || `Application Link #${link.id}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSVG = () => {
    const svgElement = document.getElementById(`qr-svg-${link.id}`);
    if (!svgElement) return;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `QR_${(link.title || `link_${link.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5 truncate max-w-xs">
                Token: {link.token}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* QR Code Container */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-indigo-200 bg-slate-50/70 p-6 space-y-3">
          <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-200">
            <QRCodeSVG
              id={`qr-svg-${link.id}`}
              value={url}
              size={220}
              level="M"
              includeMargin={true}
              bgColor="#ffffff"
              fgColor="#000000"
              className="h-auto w-full max-w-[220px]"
            />
          </div>
          <div className="text-center space-y-0.5">
            <p className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Scan with any Smartphone Camera
            </p>
            <p className="text-[11px] text-slate-500">
              Directly loads candidate intake form with session isolation
            </p>
          </div>
        </div>

        {/* Copy URL Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Direct Candidate URL
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <input
              type="text"
              readOnly
              value={url}
              className="w-full bg-transparent font-mono text-xs text-slate-800 outline-hidden select-all"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenShare && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenShare(link, 'whatsapp');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenShare(link, 'email');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5 text-blue-600" />
                  <span>Email</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleDownloadSVG}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Download SVG</span>
            </button>
          </div>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
            <span>Open Link</span>
          </a>
        </div>
      </div>
    </div>
  );
};
