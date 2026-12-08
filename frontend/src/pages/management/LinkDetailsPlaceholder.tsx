import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { QrCode, ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';

export const LinkDetailsPlaceholder: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/links"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Links</span>
            </Link>
            <span className="text-slate-300">•</span>
            <span className="font-mono text-xs font-bold text-slate-500">ID #{id}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Drive Command Center #{id}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Dedicated hiring drive command center with print-ready QR codes and drive applicant tracking.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <span>View on Dashboard</span>
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
        </Link>
      </div>

      {/* Placeholder Body */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4 max-w-2xl mx-auto my-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-2xs">
          <QrCode className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Dedicated Drive Command Center (ID: {id})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            This screen will host high-resolution printable posters, drive conversion metrics, and candidate export tools in Phase 3.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-2">
          <span className="font-bold text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Drive Data Integrity:</span>
          </span>
          <p className="text-slate-600">
            All forms submitted under this link remain fully recorded in the database. You can review them immediately by clicking &quot;View Forms&quot; on the main Dashboard.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-500 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Dashboard Table</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LinkDetailsPlaceholder;
