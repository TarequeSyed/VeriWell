/**
 * Zero-dependency runtime bridge to Capacitor Native Plugins.
 *
 * When running inside the Android APK (`google-apk`), Capacitor injects
 * `window.Capacitor` and `window.Capacitor.Plugins` at runtime.
 * On the Web, `isCapacitorNative()` returns `false` and all web APIs run untouched.
 */

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    SpeechRecognition?: {
      available: () => Promise<{ available: boolean }>;
      requestPermissions: () => Promise<{ speechRecognition: string }>;
      start: (opts: {
        language?: string;
        maxResults?: number;
        prompt?: string;
        partialResults?: boolean;
        popup?: boolean;
      }) => Promise<{ matches?: string[] }>;
      stop: () => Promise<void>;
    };
    TextToSpeech?: {
      speak: (opts: {
        text: string;
        lang?: string;
        rate?: number;
        pitch?: number;
        volume?: number;
      }) => Promise<void>;
      stop: () => Promise<void>;
    };
    FirebaseAuthentication?: {
      signInWithGoogle: () => Promise<{
        credential?: { idToken?: string | null };
      }>;
      signOut: () => Promise<void>;
    };
  };
}

function getCap(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isCapacitorNative(): boolean {
  try {
    return Boolean(getCap()?.isNativePlatform?.());
  } catch {
    return false;
  }
}

export async function nativeSpeechToText(lang: 'en' | 'hi'): Promise<string> {
  const plugin = getCap()?.Plugins?.SpeechRecognition;
  if (!plugin) {
    throw new Error('Native SpeechRecognition plugin unavailable.');
  }
  await plugin.requestPermissions();
  const res = await plugin.start({
    language: lang === 'hi' ? 'hi-IN' : 'en-IN',
    maxResults: 1,
    partialResults: false,
    popup: false,
  });
  return res?.matches?.[0]?.trim() || '';
}

export async function stopNativeSpeechToText(): Promise<void> {
  const plugin = getCap()?.Plugins?.SpeechRecognition;
  if (plugin) {
    await plugin.stop().catch(() => {});
  }
}

export async function nativeSpeak(text: string, lang: 'en' | 'hi'): Promise<void> {
  const plugin = getCap()?.Plugins?.TextToSpeech;
  if (!plugin) {
    throw new Error('Native TextToSpeech plugin unavailable.');
  }
  await plugin.speak({
    text,
    lang: lang === 'hi' ? 'hi-IN' : 'en-IN',
    rate: lang === 'hi' ? 0.95 : 1.0,
    pitch: 1.0,
    volume: 1.0,
  });
}

export async function nativeStopSpeak(): Promise<void> {
  const plugin = getCap()?.Plugins?.TextToSpeech;
  if (plugin) {
    await plugin.stop().catch(() => {});
  }
}

export async function nativeGoogleSignInIdToken(): Promise<string> {
  const plugin = getCap()?.Plugins?.FirebaseAuthentication;
  if (!plugin) {
    throw new Error('Native FirebaseAuthentication plugin unavailable.');
  }
  const res = await plugin.signInWithGoogle();
  const idToken = res?.credential?.idToken;
  if (!idToken) {
    throw new Error('Google Sign-In did not return an ID token.');
  }
  return idToken;
}

export async function nativeSignOut(): Promise<void> {
  const plugin = getCap()?.Plugins?.FirebaseAuthentication;
  if (plugin) {
    await plugin.signOut().catch(() => {});
  }
}

export function consumeNativeSharedText(): string | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    VeriWellNativeShare?: { consumePendingShare?: () => string | null };
    __VERIWELL_PENDING_SHARE__?: string | null;
  };
  try {
    const nativeText = win.VeriWellNativeShare?.consumePendingShare?.();
    if (nativeText && nativeText.trim()) {
      win.__VERIWELL_PENDING_SHARE__ = null;
      return nativeText.trim();
    }
  } catch {
    /* ignore */
  }
  if (win.__VERIWELL_PENDING_SHARE__ && win.__VERIWELL_PENDING_SHARE__.trim()) {
    const txt = win.__VERIWELL_PENDING_SHARE__.trim();
    win.__VERIWELL_PENDING_SHARE__ = null;
    return txt;
  }
  return null;
}

export function extractSharedYouTubeUrl(rawText: string): string | null {
  const match = rawText.match(
    /https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?[^\s]+|shorts\/[^\s]+|embed\/[^\s]+)|youtu\.be\/[^\s]+)/i
  );
  return match ? match[0] : null;
}
