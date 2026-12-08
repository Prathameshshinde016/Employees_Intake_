import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, MessageSquare, ArrowLeft, Sparkles } from 'lucide-react';

export const TemplatesPlaceholder: React.FC = () => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 text-purple-700 px-2.5 py-0.5 text-xs font-bold border border-purple-200">
              <FileText className="h-3.5 w-3.5" />
              Communication
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Communication Templates
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Standardize and customize WhatsApp invitation text and Email announcements for candidates.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Dashboard</span>
        </Link>
      </div>

      {/* Module Overview Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4 max-w-2xl mx-auto my-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 shadow-2xs">
          <MessageSquare className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Recruiter Message Templates
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            In Phase 5, this screen will provide reusable WhatsApp and Email message editors with dynamic variables and smartphone previews.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-2">
          <div className="font-bold text-slate-700 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-purple-600" />
            <span>Sharing Currently Available:</span>
          </div>
          <p className="text-slate-600">
            You can already customize and share WhatsApp &amp; Email messages for any link by clicking the <strong>Share</strong> button next to any link on the <strong>Dashboard</strong>.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-500 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Dashboard Sharing</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TemplatesPlaceholder;
