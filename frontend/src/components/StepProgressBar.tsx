import React from 'react';
import { User, MapPin, FileCheck2, Briefcase, Check } from 'lucide-react';

interface StepProgressBarProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
}

const STEPS = [
  { step: 1, label: 'Identity', icon: User },
  { step: 2, label: 'Address', icon: MapPin },
  { step: 3, label: 'Documents', icon: FileCheck2 },
  { step: 4, label: 'Roles', icon: Briefcase },
];

export const StepProgressBar: React.FC<StepProgressBarProps> = ({ currentStep }) => {
  const percentMap = {
    1: 25,
    2: 50,
    3: 75,
    4: 95,
    5: 100,
  };
  const percentage = percentMap[currentStep] || 25;

  return (
    <div className="mb-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-lg shadow-indigo-950/20 border border-indigo-900/40">
      {/* Top row: Status info and percent */}
      <div className="flex items-center justify-between pb-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="font-semibold text-slate-200">
            {currentStep === 1 && 'Step 1 of 4 • Basic Identity'}
            {currentStep === 2 && 'Step 2 of 4 • Location Details'}
            {currentStep === 3 && 'Step 3 of 4 • Document Readiness'}
            {currentStep === 4 && 'Step 4 of 4 • Role Preferences'}
            {currentStep === 5 && 'Final Stage • Application Review'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-indigo-300 bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
          <span>{percentage}% Done</span>
        </div>
      </div>

      {/* Animated Gradient Progress Bar */}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-400 to-emerald-400 transition-all duration-700 ease-out shadow-sm shadow-blue-500/50"
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Step Milestone Indicators */}
      <div className="mt-3.5 grid grid-cols-4 gap-1">
        {STEPS.map(({ step, label, icon: Icon }) => {
          const isDone = currentStep > step;
          const isCurrent = currentStep === step;

          return (
            <div key={step} className="flex flex-col items-center text-center">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                  isDone
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                    : isCurrent
                    ? 'bg-blue-600 text-white ring-2 ring-blue-300 ring-offset-2 ring-offset-slate-900 shadow-md shadow-blue-500/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                }`}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
              </div>
              <span
                className={`mt-1 text-[10px] font-medium transition-colors ${
                  isDone
                    ? 'text-emerald-300 font-semibold'
                    : isCurrent
                    ? 'text-blue-300 font-bold'
                    : 'text-slate-400'
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
