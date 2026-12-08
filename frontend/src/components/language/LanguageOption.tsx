import React, { useState, useEffect } from 'react';
import { Check, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '@/types';
import { playSpeech, stopSpeech, isSpeechSynthesisSupported } from '@/utils/speechHelper';
import { LANGUAGE_CONTINUE_AUDIO } from '@/components/language/AudioHelp';

export interface LanguageItem {
  code: Language;
  primaryLabel: string;
  nativeLabel?: string;
  supportingText: string;
}

interface LanguageOptionProps {
  item: LanguageItem;
  isSelected: boolean;
  onSelect: (code: Language) => void;
}

export const LanguageOption: React.FC<LanguageOptionProps> = ({
  item,
  isSelected,
  onSelect,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (isSpeaking) {
        stopSpeech();
      }
    };
  }, [isSpeaking]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onSelect(item.code);
    }
  };

  const handleListenLanguage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSpeechSynthesisSupported()) return;

    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }

    const speechInfo = LANGUAGE_CONTINUE_AUDIO[item.code] || {
      text: `Continue your application form in ${item.primaryLabel}`,
      langCode: 'en-IN',
    };

    playSpeech(
      speechInfo.text,
      speechInfo.langCode,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false),
      () => setIsSpeaking(false)
    );
  };

  return (
    <div
      role="radio"
      aria-checked={isSelected}
      tabIndex={isSelected ? 0 : -1}
      onClick={() => onSelect(item.code)}
      onKeyDown={handleKeyDown}
      className={`group relative flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
        isSelected
          ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20 shadow-sm'
          : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50'
      }`}
    >
      <div className="flex items-center gap-3 sm:gap-3.5 pr-2">
        {/* Accessible radio check indicator */}
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${
            isSelected
              ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
              : 'border-slate-300 bg-white group-hover:border-slate-400'
          }`}
          aria-hidden="true"
        >
          {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </div>

        <div>
          <div className="flex items-baseline gap-1.5 font-bold text-slate-900 text-base leading-snug">
            <span>{item.primaryLabel}</span>
            {item.nativeLabel && (
              <span className="text-sm font-medium text-slate-600">
                / {item.nativeLabel}
              </span>
            )}
          </div>
          <p
            className={`text-xs mt-0.5 transition-colors ${
              isSelected ? 'font-medium text-blue-700' : 'text-slate-500'
            }`}
          >
            {item.supportingText}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Per-language listen button */}
        <button
          type="button"
          onClick={handleListenLanguage}
          title={`Listen in ${item.primaryLabel}`}
          aria-label={`Listen in ${item.primaryLabel}`}
          className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
            isSpeaking
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 active:scale-95'
          }`}
        >
          {isSpeaking ? (
            <VolumeX className="h-4 w-4 animate-pulse" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>

        {/* Selected Badge */}
        {isSelected && (
          <span className="hidden sm:inline-flex items-center rounded-md bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
            Selected
          </span>
        )}
      </div>
    </div>
  );
};
