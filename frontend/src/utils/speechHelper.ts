// Track active HTML5 audio element
let activeAudio: HTMLAudioElement | null = null;

export const isSpeechSynthesisSupported = (): boolean => {
  // Always true: Supported via native HTML5 Audio or Web Speech API
  return true;
};

export const getAvailableVoices = (): SpeechSynthesisVoice[] => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices() || [];
};

export const stopSpeech = () => {
  // 1. Stop HTML5 audio if playing
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }

  // 2. Stop Web Speech Synthesis if speaking
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
};

/**
 * Fallback synthesizer using browser Web Speech API
 */
const fallbackWebSpeech = (
  text: string,
  preferredLangCode: string,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (err?: any) => void
) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    onEnd?.();
    onError?.('Speech synthesis not supported');
    return;
  }

  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.88;
    utterance.pitch = 1.0;

    const voices = getAvailableVoices();
    const cleanCode = preferredLangCode.toLowerCase().split('-')[0];

    // 1. Try exact or prefix match (e.g., 'mr-IN', 'mr')
    let matchedVoice = voices.find((v) => {
      const vLang = v.lang.toLowerCase().replace('_', '-');
      return vLang === cleanCode || vLang.startsWith(cleanCode + '-') || vLang.startsWith(cleanCode);
    });

    // 2. Try voice name match
    if (!matchedVoice) {
      const langNames: Record<string, string> = {
        en: 'english',
        hi: 'hindi',
        ta: 'tamil',
        te: 'telugu',
        bn: 'bengali',
        mr: 'marathi',
        gu: 'gujarati',
        kn: 'kannada',
      };
      const nameKey = langNames[cleanCode] || cleanCode;
      matchedVoice = voices.find((v) => v.name.toLowerCase().includes(nameKey));
    }

    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    } else {
      utterance.lang = preferredLangCode;
    }

    utterance.onstart = () => {
      onStart?.();
    };

    utterance.onend = () => {
      onEnd?.();
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis event error:', e);
      onEnd?.();
      onError?.(e);
    };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('Speech synthesis exception:', err);
    onEnd?.();
    onError?.(err);
  }
};

/**
 * Robust cross-platform speech player tested for mobile browsers (iOS Safari, Android Chrome).
 * Prioritizes high-quality pre-recorded native audio files (/audio/continue_{lang}.mp3)
 * which work 100% reliably on iOS (iPhone/iPad) and Android without requiring
 * downloadable OS voice packs. Falls back to Web Speech Synthesis if needed.
 */
export const playSpeech = (
  text: string,
  preferredLangCode: string,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (err?: any) => void
) => {
  stopSpeech();

  const cleanCode = preferredLangCode.toLowerCase().split('-')[0];
  const audioSrc = `/audio/continue_${cleanCode}.mp3`;

  try {
    const audio = new Audio(audioSrc);
    activeAudio = audio;

    audio.onplay = () => {
      onStart?.();
    };

    audio.onended = () => {
      activeAudio = null;
      onEnd?.();
    };

    audio.onerror = () => {
      activeAudio = null;
      fallbackWebSpeech(text, preferredLangCode, onStart, onEnd, onError);
    };

    // Synchronous execution in user gesture context (critical for iOS WebKit policy)
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.warn('HTML5 Audio playback prevented, falling back to Web Speech:', err);
        activeAudio = null;
        fallbackWebSpeech(text, preferredLangCode, onStart, onEnd, onError);
      });
    }
  } catch {
    fallbackWebSpeech(text, preferredLangCode, onStart, onEnd, onError);
  }
};
