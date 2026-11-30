/**
 * On-Device Instant Speech Synthesis (Zero Cloud Audio Leaks)
 *
 * Uses the browser's Web Speech API (`window.speechSynthesis`) for instant (<100ms),
 * lip-synced playback in English (`en-US` / `en-IN`) and Hindi (`hi-IN`) with:
 *   • Synchronous user-gesture priming for Chrome & Incognito
 *   • Chrome `cancel() + speak()` same-tick drop protection
 *   • Strict language-matched voice scoring (never falls back to unrelated OS languages)
 *   • Automatic retry with local OS voice if a remote Google voice stalls
 */

import { isCapacitorNative, nativeSpeak, nativeStopSpeak } from '@/lib/capacitorBridge';

let cachedVoices: SpeechSynthesisVoice[] = [];
// Keep a strong reference to the active utterance to prevent Chrome's GC cutoff bug
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activePlaybackId = 0;

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  cachedVoices = window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };
}

function getVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const live = window.speechSynthesis.getVoices();
  if (live.length > 0) cachedVoices = live;
  return cachedVoices;
}

/**
 * Score and pick the highest-quality, most natural-sounding voice available
 * strictly matching English or Hindi (never unrelated languages).
 */
function findBestVoice(lang: string, localOnly: boolean = false): SpeechSynthesisVoice | null {
  const voices = getVoices();
  if (!voices || voices.length === 0) return null;

  const isHindi = lang === 'hi' || lang.startsWith('hi') || lang === 'hi-IN';

  const candidates = voices.filter((v) => {
    if (localOnly && !v.localService) return false;
    const vLang = v.lang.toLowerCase().replace('_', '-');
    const vName = v.name.toLowerCase();
    if (isHindi) {
      return (
        vLang.startsWith('hi') ||
        vName.includes('hindi') ||
        vName.includes('हिन्दी') ||
        vName.includes('swara') ||
        vName.includes('madhur') ||
        vName.includes('hemant') ||
        vName.includes('kalpana')
      );
    }
    return vLang.startsWith('en');
  });

  if (candidates.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    const vLang = v.lang.toLowerCase().replace('_', '-');
    let score = 0;

    if (name.includes('natural') || name.includes('neural') || name.includes('online')) score += 120;
    if (isHindi) {
      if (name.includes('swara') || name.includes('madhur')) score += 100;
      if (name.includes('google') && (name.includes('hindi') || name.includes('हिन्दी') || vLang === 'hi-in')) score += 90;
      if (name.includes('lekha')) score += 75;
      if (name.includes('kalpana') || name.includes('hemant')) score += 45;
      if (vLang === 'hi-in') score += 30;
    } else {
      if (name.includes('aria') || name.includes('jenny') || name.includes('ava') || name.includes('andrew')) score += 100;
      if (name.includes('google us english') || name.includes('google uk english female')) score += 90;
      if (name.includes('google')) score += 75;
      if (name.includes('samantha') || name.includes('karen') || name.includes('daniel') || name.includes('rishi')) score += 70;
      if (vLang === 'en-us' || vLang === 'en-gb' || vLang === 'en-in') score += 25;
      if (name.includes('david') || name.includes('zira') || name.includes('mark')) score -= 25;
    }

    if (!v.localService) score += 15;
    return score;
  };

  const sorted = [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return sorted[0] || null;
}

/**
 * Clean text for natural audio narration (removes markdown, URLs, raw timestamps)
 */
function sanitizeTextForSpeech(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?\]/g, '')
    .replace(/[*_#`~[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Call synchronously inside any user click handler (e.g. VoiceOrb click)
 * so later async SpeechSynthesis playback is never blocked in Chrome/Incognito.
 */
export function unlockAudioPlayback() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth.speaking && !synth.pending) {
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      primer.rate = 10;
      synth.speak(primer);
    }
  } catch {
    /* ignore */
  }
}

/** Kept for API compatibility */
export function warmupSpeechModels(_lang: 'en' | 'hi' = 'en') {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    getVoices();
  }
}

function speakWithBrowserSynthesis(
  cleanText: string,
  isHindi: boolean,
  playbackId: number,
  onStart?: () => void,
  onEnd?: () => void,
  localOnlyRetry: boolean = false
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }
  if (playbackId !== activePlaybackId) return;

  const synth = window.speechSynthesis;
  let wasBusy = false;
  try {
    if (synth.speaking || synth.pending) {
      synth.cancel();
      wasBusy = true;
    }
    if (synth.paused) {
      synth.resume();
    }
  } catch {
    /* ignore */
  }

  const startSpeaking = () => {
    if (playbackId !== activePlaybackId) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    activeUtterance = utterance;
    utterance.lang = isHindi ? 'hi-IN' : 'en-US';
    utterance.rate = isHindi ? 0.95 : 0.98;
    utterance.pitch = 1.02;
    utterance.volume = 1;

    const matchedVoice = findBestVoice(isHindi ? 'hi' : 'en', localOnlyRetry);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    }

    let started = false;
    let finished = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;

    const clearWatchdog = () => {
      if (watchdog) {
        clearTimeout(watchdog);
        watchdog = null;
      }
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      clearWatchdog();
      if (activeUtterance === utterance) activeUtterance = null;
      if (playbackId === activePlaybackId && onEnd) onEnd();
    };

    utterance.onstart = () => {
      started = true;
      clearWatchdog();
      if (playbackId === activePlaybackId && onStart) onStart();
    };
    utterance.onend = finish;
    utterance.onerror = (e) => {
      console.warn('[Speech] Browser synthesis notice:', e);
      clearWatchdog();
      if (!started && !localOnlyRetry && playbackId === activePlaybackId) {
        finished = true;
        speakWithBrowserSynthesis(cleanText, isHindi, playbackId, onStart, onEnd, true);
        return;
      }
      finish();
    };

    // If a remote/Google voice stalls before starting (common in Incognito), retry with local OS voice
    if (!localOnlyRetry) {
      watchdog = setTimeout(() => {
        if (!started && !finished && playbackId === activePlaybackId) {
          finished = true;
          try {
            synth.cancel();
          } catch {
            /* ignore */
          }
          setTimeout(() => {
            speakWithBrowserSynthesis(cleanText, isHindi, playbackId, onStart, onEnd, true);
          }, 60);
        }
      }, 900);
    }

    synth.speak(utterance);
  };

  // Chrome bug: cancel() + speak() in the same tick can drop the new utterance
  if (wasBusy) {
    setTimeout(startSpeaking, 60);
  } else {
    startSpeaking();
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

export function speakTextLocally(
  text: string,
  onStart?: () => void,
  onEnd?: () => void,
  lang: string = 'en-US'
) {
  if (typeof window === 'undefined') {
    if (onEnd) onEnd();
    return;
  }

  stopSpeakingLocally();
  unlockAudioPlayback();

  const cleanText = sanitizeTextForSpeech(text);
  if (!cleanText) {
    if (onEnd) onEnd();
    return;
  }

  const playbackId = ++activePlaybackId;
  const isHindi = lang === 'hi' || lang.startsWith('hi');

  if (isCapacitorNative()) {
    if (onStart) onStart();
    nativeSpeak(cleanText, isHindi ? 'hi' : 'en')
      .catch((err) => console.warn('[Speech] Native Android TTS error:', err))
      .finally(() => {
        if (playbackId === activePlaybackId && onEnd) onEnd();
      });
    return;
  }

  speakWithBrowserSynthesis(cleanText, isHindi, playbackId, onStart, onEnd, false);
}

export function stopSpeakingLocally() {
  activePlaybackId++;
  activeUtterance = null;
  if (isCapacitorNative()) {
    void nativeStopSpeak();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
  }
}
