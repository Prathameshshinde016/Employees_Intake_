import React from 'react';
import { Smartphone, Zap, Sparkles, CheckCircle2 } from 'lucide-react';

export const IntroHeroCard: React.FC = () => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-md">
      {/* Decorative gradient background glow */}
      <div 
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-blue-500/20 blur-2xl" 
        aria-hidden="true" 
      />
      <div 
        className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-indigo-500/20 blur-xl" 
        aria-hidden="true" 
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs font-semibold text-blue-200 border border-blue-400/30">
            <Zap className="h-3 w-3 text-blue-300" aria-hidden="true" />
            <span>Fast Track Intake</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Paperless &amp; Simple
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-sm">
            Zero paperwork. Complete your basic details and preferences directly on your phone.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-blue-200/90">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Instant Autosave
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Multi-Language
            </span>
          </div>
        </div>

        {/* Visual Illustration Badge */}
        <div className="hidden sm:flex shrink-0 items-center justify-center">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 p-3 shadow-inner backdrop-blur-md border border-white/15">
            <Smartphone className="h-10 w-10 text-blue-300" aria-hidden="true" />
            <div className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-white shadow-md">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
