import React from 'react';
import type { TranslationSchema } from '@/i18n';
import { User, Heart, Sparkles } from 'lucide-react';

interface GenderSelectorProps {
  value: 'male' | 'female' | 'other' | null;
  onChange: (val: 'male' | 'female' | 'other') => void;
  error?: string;
  labels: TranslationSchema['step1']['fields']['gender'];
  disabled?: boolean;
}

export const GenderSelector: React.FC<GenderSelectorProps> = ({
  value,
  onChange,
  error,
  labels,
  disabled = false,
}) => {
  const options = [
    {
      key: 'male' as const,
      label: labels.options.male,
      icon: User,
      activeColor: 'border-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 text-white ring-2 ring-blue-500/25 shadow-md shadow-blue-500/20',
      badgeColor: 'bg-white/20 text-white',
    },
    {
      key: 'female' as const,
      label: labels.options.female,
      icon: Heart,
      activeColor: 'border-rose-600 bg-gradient-to-r from-rose-500 to-pink-600 text-white ring-2 ring-rose-500/25 shadow-md shadow-rose-500/20',
      badgeColor: 'bg-white/20 text-white',
    },
    {
      key: 'other' as const,
      label: labels.options.other,
      icon: Sparkles,
      activeColor: 'border-purple-600 bg-gradient-to-r from-purple-600 to-violet-600 text-white ring-2 ring-purple-500/25 shadow-md shadow-purple-500/20',
      badgeColor: 'bg-white/20 text-white',
    },
  ];

  return (
    <div className="space-y-2" role="group" aria-labelledby="gender-group-label">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
        <label id="gender-group-label" className="text-sm font-semibold text-slate-800">
          {labels.label} <span className="text-rose-500">*</span>
        </label>
        <span className="text-xs text-slate-500">{labels.help}</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {options.map((opt) => {
          const isSelected = value === opt.key;
          const Icon = opt.icon;

          return (
            <button
              key={opt.key}
              type="button"
              id={`gender-${opt.key}`}
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(opt.key)}
              className={`group relative flex flex-col items-center justify-center p-3 rounded-2xl border text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 select-none min-h-[58px] cursor-pointer hover:shadow-xs active:scale-95 ${
                isSelected
                  ? `${opt.activeColor} shadow-sm font-bold`
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                    isSelected ? opt.badgeColor : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="truncate">{opt.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <p id="gender-error" className="text-xs font-medium text-rose-600 mt-1" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
