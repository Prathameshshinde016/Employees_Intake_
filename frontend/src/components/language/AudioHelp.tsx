import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { Language } from '@/types';
import { playSpeech, stopSpeech, isSpeechSynthesisSupported } from '@/utils/speechHelper';

interface AudioHelpProps {
  selectedLanguage: Language;
}

export const LANGUAGE_CONTINUE_AUDIO: Record<
  Language,
  { text: string; langCode: string; languageName: string }
> = {
  en: {
    text: 'Continue your application form in English',
    langCode: 'en-IN',
    languageName: 'English',
  },
  hi: {
    text: 'हिंदी में अपना आवेदन पत्र जारी रखें',
    langCode: 'hi-IN',
    languageName: 'Hindi',
  },
  ta: {
    text: 'தமிழில் உங்கள் விண்ணப்பப் படிவத்தைத் தொடரவும்',
    langCode: 'ta-IN',
    languageName: 'Tamil',
  },
  te: {
    text: 'తెలుగులో మీ దరఖాస్తు ఫారమ్‌ను కొనసాగించండి',
    langCode: 'te-IN',
    languageName: 'Telugu',
  },
  bn: {
    text: 'বাংলায় আপনার আবেদনপত্র পূরণ করা চালিয়ে যান',
    langCode: 'bn-IN',
    languageName: 'Bengali',
  },
  mr: {
    text: 'मराठीत आपला अर्ज भरणे पुढे सुरू ठेवा',
    langCode: 'mr-IN',
    languageName: 'Marathi',
  },
  gu: {
    text: 'ગુજરાતીમાં તમારું અરજી ફોર્મ આગળ વધારો',
    langCode: 'gu-IN',
    languageName: 'Gujarati',
  },
  kn: {
    text: 'ಕನ್ನಡದಲ್ಲಿ ನಿಮ್ಮ ಅರ್ಜಿ ನಮೂನೆಯನ್ನು ಮುಂದುವರಿಸಿ',
    langCode: 'kn-IN',
    languageName: 'Kannada',
  },
};

export const AudioHelp: React.FC<AudioHelpProps> = ({ selectedLanguage }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    setIsSupported(isSpeechSynthesisSupported());

    return () => {
      stopSpeech();
    };
  }, []);

  // When selected language changes, stop active playback if playing
  useEffect(() => {
    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
    }
  }, [selectedLanguage]);

  const script = LANGUAGE_CONTINUE_AUDIO[selectedLanguage] || LANGUAGE_CONTINUE_AUDIO.en;

  const handleToggleAudio = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isSupported) return;

    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
      return;
    }

    playSpeech(
      script.text,
      script.langCode,
      () => setIsPlaying(true),
      () => setIsPlaying(false),
      () => setIsPlaying(false)
    );
  };

  return (
    <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3 sm:p-4 transition-colors">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            {isPlaying ? (
              <span className="flex h-4 w-4 items-center justify-center gap-0.5">
                <span className="h-4 w-1 animate-pulse rounded-full bg-white" />
                <span className="h-2 w-1 animate-pulse rounded-full bg-white delay-100" />
                <span className="h-3 w-1 animate-pulse rounded-full bg-white delay-200" />
              </span>
            ) : (
              <Volume2 className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-slate-900 text-xs sm:text-sm truncate">
              Audio Instructions / आवाज़ सुनें
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {isPlaying ? 'Playing spoken instructions...' : 'Tap Listen to hear instructions'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleAudio}
          disabled={!isSupported}
          aria-label={isPlaying ? 'Stop listening' : 'Listen audio instructions'}
          className={`shrink-0 min-h-[40px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 ${
            isPlaying
              ? 'bg-rose-600 text-white hover:bg-rose-500'
              : 'bg-white text-blue-700 border border-blue-200 hover:bg-blue-50 hover:border-blue-300'
          } ${!isSupported ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          {isPlaying ? (
            <>
              <VolumeX className="h-4 w-4" aria-hidden="true" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span>Listen</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
export default AudioHelp;
