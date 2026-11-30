/**
 * VoiceOrb — the floating magenta/white ambient voice assistant.
 *
 * States:
 *   idle      → half-hidden at bottom-center, breathing glow
 *   listening → full size, pulsing rings, mic active
 *   thinking  → spinning arc, waiting for Gemini intent parse
 *   speaking  → wave bars, TTS playing
 *   error     → brief red flash then back to idle
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, X } from 'lucide-react';
import { useVoiceCommand } from '@/contexts/VoiceCommandContext';
import { parseVoiceIntent, getConfirmationPhrase, VoiceTurn } from '@/services/voice/intentParser';
import { speakTextLocally, stopSpeakingLocally, unlockAudioPlayback, warmupSpeechModels } from '@/services/speech';
import { isCapacitorNative, nativeSpeechToText, stopNativeSpeechToText } from '@/lib/capacitorBridge';

/** Promise wrapper around speakTextLocally */
function speakAsync(text: string, lang: 'en' | 'hi'): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    speakTextLocally(text, undefined, finish, lang === 'hi' ? 'hi-IN' : 'en-US');
    // Safety ceiling if model download or synthesis stalls; normal playback resolves via onEnd
    setTimeout(finish, Math.max(text.length * 95 + 20000, 25000));
  });
}

type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

// Web Speech Recognition shim
const SpeechRecognition =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

interface VoiceOrbProps {
  lang?: 'en' | 'hi';
}

export function VoiceOrb({ lang = 'en' }: VoiceOrbProps) {
  const [state, setState] = useState<OrbState>('idle');
  const [isOpen, setIsOpen] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusText, setStatusText] = useState('');
  const [speechLang, setSpeechLang] = useState<'en' | 'hi'>(lang);
  const { dispatch, getAppContext } = useVoiceCommand();

  useEffect(() => {
    setSpeechLang(lang);
  }, [lang]);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const transcriptRef = useRef('');
  const historyRef = useRef<VoiceTurn[]>([]);

  const pushHistory = useCallback((userText: string, assistantText: string) => {
    historyRef.current = [
      ...historyRef.current,
      { role: 'user' as const, text: userText },
      { role: 'assistant' as const, text: assistantText },
    ].slice(-8);
  }, []);

  const processTranscript = useCallback(
    async (finalTranscript: string) => {
      if (!finalTranscript.trim()) {
        setState('idle');
        setStatusText('');
        return;
      }

      setState('thinking');
      setStatusText(lang === 'hi' ? 'समझ रहा हूँ...' : 'Understanding...');

      try {
        const appContext = getAppContext();
        const result = await parseVoiceIntent(finalTranscript, appContext, historyRef.current, lang);

        if (result.type === 'answer') {
          const ttsLang = lang === 'hi' ? 'hi' : (result.lang ?? lang);
          setState('speaking');
          setStatusText(result.text);
          pushHistory(finalTranscript, result.text);
          await speakAsync(result.text, ttsLang);
          setState('idle');
          setStatusText('');
          return;
        }

        const { cmd } = result;
        const effectiveLang = lang === 'hi' ? 'hi' : (cmd.lang ?? lang);
        const confirmation = getConfirmationPhrase(cmd.action, effectiveLang);

        setState('speaking');
        setStatusText(confirmation);
        await speakAsync(confirmation, effectiveLang);

        if (cmd.action === 'unknown') {
          setState('idle');
          setStatusText('');
          return;
        }

        setState('thinking');
        setStatusText(effectiveLang === 'hi' ? 'काम कर रहा हूँ...' : 'Working on it...');

        const resultText = await dispatch(cmd);

        if (resultText && resultText !== 'Done.') {
          pushHistory(finalTranscript, resultText);
          setState('speaking');
          setStatusText(resultText.slice(0, 90) + (resultText.length > 90 ? '...' : ''));
          await speakAsync(resultText, effectiveLang);
        } else {
          pushHistory(finalTranscript, confirmation);
        }

        setState('idle');
        setStatusText('');
      } catch (err) {
        console.error('[VoiceOrb] dispatch error:', err);
        setState('error');
        setStatusText('Something went wrong. Please try again.');
        setTimeout(() => { setState('idle'); setStatusText(''); }, 3000);
      }
    },
    [lang, dispatch, getAppContext, pushHistory]
  );

  // ── Speech Recognition setup ───────────────────────────────────────────────

  const stopListening = useCallback(() => {
    if (isCapacitorNative()) {
      void stopNativeSpeechToText();
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
    }
    isListeningRef.current = false;
  }, []);

  const startListening = useCallback(() => {
    if (isCapacitorNative()) {
      stopSpeakingLocally();
      isListeningRef.current = true;
      transcriptRef.current = '';
      setState('listening');
      setTranscript('');
      setStatusText(speechLang === 'hi' ? 'सुन रहा हूँ...' : 'Listening...');

      nativeSpeechToText(speechLang)
        .then((spoken) => {
          isListeningRef.current = false;
          transcriptRef.current = spoken;
          setTranscript(spoken);
          void processTranscript(spoken);
        })
        .catch((err) => {
          isListeningRef.current = false;
          console.warn('[VoiceOrb] native STT error:', err);
          setStatusText(speechLang === 'hi' ? 'आवाज़ समझ नहीं आई। फिर से प्रयास करें।' : 'Could not capture speech. Please try again.');
          setState('error');
          setTimeout(() => { setState('idle'); setStatusText(''); }, 3000);
        });
      return;
    }

    if (!SpeechRecognition) {
      setStatusText('Speech recognition is not supported in this browser. Please use Chrome.');
      setState('error');
      setTimeout(() => setState('idle'), 3000);
      return;
    }

    stopSpeakingLocally();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.abort();
      } catch {
        /* ignore */
      }
      recognitionRef.current = null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = speechLang === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      isListeningRef.current = true;
      transcriptRef.current = '';
      setState('listening');
      setTranscript('');
      setStatusText(speechLang === 'hi' ? 'सुन रहा हूँ...' : 'Listening...');
    };

    recognition.onresult = (event: any) => {
      const interim = Array.from(event.results as any[])
        .map((r: any) => r[0].transcript)
        .join('');
      transcriptRef.current = interim;
      setTranscript(interim);
    };

    recognition.onerror = (event: any) => {
      console.warn('[VoiceOrb] recognition error:', event.error);
      if (event.error === 'no-speech') {
        setStatusText(speechLang === 'hi' ? 'कोई आवाज़ नहीं मिली।' : 'No speech detected. Try again.');
      } else if (event.error === 'not-allowed') {
        setStatusText('Microphone permission denied. Please allow access.');
      } else {
        setStatusText('Could not understand. Please try again.');
      }
      setState('error');
      setTimeout(() => { setState('idle'); setStatusText(''); }, 3000);
    };

    recognition.onend = () => {
      isListeningRef.current = false;
      void processTranscript(transcriptRef.current);
    };

    recognition.start();
  }, [speechLang, processTranscript]);

  // ── Orb click handler ──────────────────────────────────────────────────────

  const handleOrbClick = useCallback(() => {
    // Unlock audio synchronously during user gesture
    unlockAudioPlayback();

    if (!isOpen) {
      setIsOpen(true);
      setTimeout(() => startListening(), 400); // let rise animation finish
      return;
    }

    if (state === 'listening') {
      stopListening();
      setState('idle');
      setStatusText('');
      return;
    }

    if (state === 'speaking') {
      stopSpeakingLocally();
      setState('idle');
      setStatusText('');
      return;
    }

    if (state === 'idle') {
      startListening();
    }
  }, [isOpen, state, startListening, stopListening]);

  const handleClose = useCallback(() => {
    stopListening();
    stopSpeakingLocally();
    setIsOpen(false);
    setState('idle');
    setTranscript('');
    setStatusText('');
  }, [stopListening]);

  // Pre-warm on-device neural TTS model for active language
  useEffect(() => {
    warmupSpeechModels(lang);
  }, [lang]);

  // Cleanup on unmount
  useEffect(() => () => { stopListening(); stopSpeakingLocally(); }, [stopListening]);

  // ── Tooltip label ──────────────────────────────────────────────────────────
  const tipLabel =
    state === 'listening' ? (lang === 'hi' ? 'रोकें' : 'Tap to stop')
    : state === 'speaking' ? (lang === 'hi' ? 'रोकें' : 'Tap to stop')
    : state === 'thinking' ? (lang === 'hi' ? 'सोच रहा हूँ...' : 'Thinking...')
    : lang === 'hi' ? 'VeriWell से बात करें' : 'Talk to VeriWell';

  // ── Colors ─────────────────────────────────────────────────────────────────
  // Magenta (#c026d3) + white gradient always; state shown via animation only

  const orbGradient = state === 'error'
    ? 'radial-gradient(circle at 38% 36%, #fff 0%, #f43f5e 55%, #9f1239 100%)'
    : 'radial-gradient(circle at 38% 36%, #ffffff 0%, #e879f9 35%, #c026d3 70%, #86198f 100%)';

  const glowColor = state === 'error' ? 'rgba(244,63,94,0.5)' : 'rgba(192,38,211,0.45)';

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed bottom-0 left-1/2 z-50 flex flex-col items-center"
      style={{ transform: 'translateX(-50%)' }}
    >
      {/* ── Expanded panel (transcript + status) ── */}
      {isOpen && (
        <div
          className="mb-3 w-72 sm:w-80 bg-white/95 backdrop-blur-md border border-plum-200 rounded-2xl shadow-2xl p-4 flex flex-col gap-2 orb-rise"
          style={{ boxShadow: '0 8px 40px rgba(192,38,211,0.18), 0 2px 8px rgba(0,0,0,0.08)' }}
        >
          {/* Header + STT Language Toggle + Close */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-plum-700 tracking-wide uppercase">
              {speechLang === 'hi' ? 'VeriWell आवाज़ सहायक' : 'VeriWell Voice Assistant'}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center bg-plum-50 border border-plum-200 rounded-md p-0.5 text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSpeechLang('en')}
                  className={`px-1.5 py-0.5 rounded transition-colors ${
                    speechLang === 'en' ? 'bg-white text-plum-950 shadow-sm' : 'text-plum-500 hover:text-plum-900'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setSpeechLang('hi')}
                  className={`px-1.5 py-0.5 rounded transition-colors ${
                    speechLang === 'hi' ? 'bg-white text-plum-950 shadow-sm' : 'text-plum-500 hover:text-plum-900'
                  }`}
                >
                  हिं
                </button>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1 rounded-lg text-plum-400 hover:text-plum-800 hover:bg-plum-50 transition-colors"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Transcript */}
          {transcript && (
            <div className="bg-plum-50 rounded-xl px-3 py-2 text-sm text-plum-800 min-h-[2.5rem] leading-snug border border-plum-100">
              {transcript}
            </div>
          )}

          {/* Status */}
          {statusText && (
            <p className={`text-xs leading-snug ${state === 'error' ? 'text-rose-600' : 'text-magenta-700'} font-medium`}>
              {statusText}
            </p>
          )}

          {/* Wave bars when speaking */}
          {state === 'speaking' && (
            <div className="flex items-end gap-1 h-6 justify-center mt-1">
              {[0.6, 1, 0.7, 1, 0.5, 0.9, 0.6].map((h, i) => (
                <div
                  key={i}
                  className="w-1 rounded-full bg-magenta-500"
                  style={{
                    height: `${h * 100}%`,
                    animation: `orb-breathe ${0.6 + i * 0.1}s ease-in-out ${i * 0.08}s infinite alternate`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Hint text */}
          {state === 'idle' && !transcript && (
            <p className="text-[11px] text-plum-400 text-center leading-snug">
              {lang === 'hi'
                ? 'उदाहरण: "मेरे पास YouTube लिंक है, verify करो"'
                : 'Try: "I have a YouTube link, verify it"'}
            </p>
          )}
        </div>
      )}

      {/* ── The Orb itself ── */}
      <div
        className="relative flex items-center justify-center cursor-pointer select-none group"
        style={{
          width: 64,
          height: 64,
          marginBottom: isOpen ? 16 : -24, // half-hidden when closed
          transition: 'margin-bottom 0.4s cubic-bezier(0.34,1.56,0.64,1)',
        }}
        onClick={handleOrbClick}
        role="button"
        tabIndex={0}
        aria-label={tipLabel}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleOrbClick(); }}
      >
        {/* Pulsing rings (listening only) */}
        {state === 'listening' && (
          <>
            <div
              className="orb-ring absolute inset-0 rounded-full border-2 border-fuchsia-400"
              style={{ opacity: 0.6 }}
            />
            <div
              className="orb-ring-2 absolute inset-0 rounded-full border-2 border-fuchsia-300"
              style={{ opacity: 0.4 }}
            />
            <div
              className="orb-ring-3 absolute inset-0 rounded-full border border-fuchsia-200"
              style={{ opacity: 0.3 }}
            />
          </>
        )}

        {/* Spinning arc (thinking) */}
        {state === 'thinking' && (
          <div
            className="orb-spin absolute inset-0 rounded-full"
            style={{
              border: '3px solid transparent',
              borderTopColor: '#e879f9',
              borderRightColor: 'rgba(232,121,249,0.3)',
            }}
          />
        )}

        {/* Main orb sphere */}
        <div
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-transform duration-300 ${
            state === 'idle' ? 'orb-breathe' : ''
          } ${isOpen ? '' : 'group-hover:scale-110'}`}
          style={{
            background: orbGradient,
            boxShadow: `0 4px 24px 4px ${glowColor}, 0 2px 8px rgba(0,0,0,0.15)`,
          }}
        >
          {/* Icon inside orb */}
          {state === 'listening' ? (
            <MicOff className="w-6 h-6 text-white drop-shadow" />
          ) : (
            <Mic className="w-6 h-6 text-white drop-shadow" />
          )}
        </div>

        {/* Tooltip (closed state only) */}
        {!isOpen && (
          <div
            className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap bg-plum-950 text-white text-[11px] font-medium px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}
          >
            {tipLabel}
          </div>
        )}
      </div>
    </div>
  );
}
