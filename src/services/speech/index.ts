/**
 * On-Device Browser Speech Synthesis (Zero Cloud Audio Leaks)
 * Supports natural dual-language playback: English (en-US / en-IN) and Hindi (hi-IN)
 */

let cachedVoices: SpeechSynthesisVoice[] = [];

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
 * for English or Hindi (preferring Neural / Online Natural / Google / Apple voices).
 */
function findBestVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = getVoices();
  if (!voices || voices.length === 0) return null;

  const isHindi = lang === 'hi' || lang.startsWith('hi') || lang === 'hi-IN';

  const candidates = voices.filter((v) => {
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

  const pool = candidates.length > 0
    ? candidates
    : isHindi
      ? voices.filter((v) => v.lang.toLowerCase().includes('in'))
      : voices;

  if (pool.length === 0) return voices[0] || null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    const vLang = v.lang.toLowerCase().replace('_', '-');
    let score = 0;

    // Top tier: Neural / Natural / Online voices (Edge/Chrome/macOS)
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
      // Deprioritize older robotic desktop voices when better ones exist
      if (name.includes('david') || name.includes('zira') || name.includes('mark')) score -= 25;
    }

    // Prefer non-localService (cloud neural browser voices) slightly over robotic offline SAPI voices
    if (!v.localService) score += 15;

    return score;
  };

  const sorted = [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a));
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

export function speakTextLocally(
  text: string,
  onStart?: () => void,
  onEnd?: () => void,
  lang: string = 'en-US'
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn('Browser SpeechSynthesis not supported on this device.');
    return;
  }

  stopSpeakingLocally();

  const cleanText = sanitizeTextForSpeech(text);
  if (!cleanText) {
    if (onEnd) onEnd();
    return;
  }

  const isHindi = lang === 'hi' || lang.startsWith('hi');
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = isHindi ? 'hi-IN' : 'en-US';
  utterance.rate = isHindi ? 0.95 : 0.97;
  utterance.pitch = 1.02;

  const matchedVoice = findBestVoice(isHindi ? 'hi' : 'en');
  if (matchedVoice) {
    utterance.voice = matchedVoice;
    utterance.lang = matchedVoice.lang;
  }

  utterance.onstart = () => {
    if (onStart) onStart();
  };

  utterance.onend = () => {
    if (onEnd) onEnd();
  };

  utterance.onerror = (e) => {
    console.warn('Speech synthesis notice:', e);
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
}

export function stopSpeakingLocally() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
