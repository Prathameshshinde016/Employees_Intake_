import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { UserCheck, ArrowLeft, ShieldCheck } from 'lucide-react';

export const CandidateDossierPlaceholder: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/candidates"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Candidates</span>
            </Link>
            <span className="text-slate-300">•</span>
            <span className="font-mono text-xs font-bold text-slate-500">Applicant ID #{id}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Candidate Verification Dossier #{id}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Full applicant identity, photo verification, documents, address, and job preferences.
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
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-2xs">
          <UserCheck className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Dedicated Candidate Dossier (ID: {id})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            In Phase 4, this screen will host full printable verification records, selfie audits, and multi-tabbed address inspections.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-2">
          <div className="font-bold text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>View Candidate Now:</span>
          </div>
          <p className="text-slate-600">
            Open the <strong>Dashboard</strong>, click <strong>&quot;View Forms&quot;</strong> on any link, and tap the candidate card to inspect their complete verification dossier immediately.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-500 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Dashboard Profile Modal</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CandidateDossierPlaceholder;
