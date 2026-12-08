import React from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ArrowLeft, Sparkles } from 'lucide-react';

export const AnalyticsPlaceholder: React.FC = () => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-xs font-bold border border-emerald-200">
              <BarChart3 className="h-3.5 w-3.5" />
              Reporting &amp; Funnel
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Analytics &amp; Insights
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Track candidate completion rates, drop-offs, regional language preferences, and top applied roles.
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
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-2xs">
          <BarChart3 className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Recruitment Funnel &amp; Reporting Studio
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            In Phase 6, this screen will visualize recruitment conversion funnels, job preference breakdowns, and language demographics.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-2">
          <div className="font-bold text-slate-700 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span>Key Metrics on Dashboard:</span>
          </div>
          <p className="text-slate-600">
            Real-time counts for <strong>Total Links</strong>, <strong>Submitted Forms</strong>, and <strong>Complete Registrations</strong> are live on the main <strong>Dashboard</strong>.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-500 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Dashboard Metrics</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPlaceholder;
