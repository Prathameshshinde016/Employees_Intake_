import React, { useRef } from 'react';
import type { Language } from '@/types';
import { LanguageOption, LanguageItem } from './LanguageOption';

interface LanguageListProps {
  selectedLanguage: Language;
  onSelectLanguage: (language: Language) => void;
}

export const LANGUAGES: LanguageItem[] = [
  {
    code: 'en',
    primaryLabel: 'English',
    supportingText: 'Continue in English',
  },
  {
    code: 'hi',
    primaryLabel: 'Hindi',
    nativeLabel: 'हिंदी',
    supportingText: 'हिंदी में जारी रखें',
  },
  {
    code: 'ta',
    primaryLabel: 'Tamil',
    nativeLabel: 'தமிழ்',
    supportingText: 'தமிழில் தொடரவும்',
  },
  {
    code: 'te',
    primaryLabel: 'Telugu',
    nativeLabel: 'తెలుగు',
    supportingText: 'తెలుగులో కొనసాగించండి',
  },
  {
    code: 'bn',
    primaryLabel: 'Bengali',
    nativeLabel: 'বাংলা',
    supportingText: 'বাংলায় চালিয়ে যান',
  },
  {
    code: 'mr',
    primaryLabel: 'Marathi',
    nativeLabel: 'मराठी',
    supportingText: 'मराठीत पुढे सुरू ठेवा',
  },
  {
    code: 'gu',
    primaryLabel: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    supportingText: 'ગુજરાતીમાં આગળ વધો',
  },
  {
    code: 'kn',
    primaryLabel: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    supportingText: 'ಕನ್ನಡದಲ್ಲಿ ಮುಂದುವರಿಯಿರಿ',
  },
];

export const LanguageList: React.FC<LanguageListProps> = ({
  selectedLanguage,
  onSelectLanguage,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const currentIndex = LANGUAGES.findIndex((l) => l.code === selectedLanguage);
    let nextIndex = currentIndex;

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % LANGUAGES.length;
      onSelectLanguage(LANGUAGES[nextIndex].code);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + LANGUAGES.length) % LANGUAGES.length;
      onSelectLanguage(LANGUAGES[nextIndex].code);
    }
  };

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label="Select your preferred application language"
      onKeyDown={handleKeyDown}
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
    >
      {LANGUAGES.map((item) => (
        <LanguageOption
          key={item.code}
          item={item}
          isSelected={selectedLanguage === item.code}
          onSelect={onSelectLanguage}
        />
      ))}
    </div>
  );
};
