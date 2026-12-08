import React from 'react';
import { Link } from 'react-router-dom';
import { Users, ArrowLeft, Sparkles } from 'lucide-react';

export const CandidatesPlaceholder: React.FC = () => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 text-blue-700 px-2.5 py-0.5 text-xs font-bold border border-blue-200">
              <Users className="h-3.5 w-3.5" />
              Applicant Tracking
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Universal Candidates Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Search, filter, and review candidate submissions across all hiring campaigns.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Dashboard Overview</span>
        </Link>
      </div>

      {/* Module Overview Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4 max-w-2xl mx-auto my-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-2xs">
          <Users className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Universal Candidates Directory
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            In Phase 4, this screen will aggregate applicants across all drives into a unified table with cross-drive search by Name, Phone, and Reference Number.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-2">
          <div className="font-bold text-slate-700 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span>How to View Candidates Right Now:</span>
          </div>
          <p className="text-slate-600">
            Go to the <strong>Dashboard</strong>, locate any link in the stored links table, and click <strong>&quot;View Forms&quot;</strong> to inspect all completed candidate profiles.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-500 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Dashboard Submissions</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CandidatesPlaceholder;
