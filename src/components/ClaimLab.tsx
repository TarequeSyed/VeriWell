import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ShieldCheck, AlertTriangle, ArrowRight, CheckCircle2, XCircle, HelpCircle, Sparkles, Lock, RefreshCw, Image as ImageIcon, Type, Upload, Volume2, VolumeX, Video, Youtube, Clock, WifiOff, Cloud, Trash2, X } from 'lucide-react';
import { verifyPublicClaimsCloud, verifyPublicImageCloud, verifyPublicVideoCloud, verifyPublicYouTubeCloud, translateAnalysisResult, setOfflineSimulation } from '../services/ai/router';
import { compressVideoForAI } from '../services/video/compressor';
import { parseYouTubeUrl, getYouTubeDurationSeconds, formatDuration, MAX_YOUTUBE_DURATION_SEC, ParsedYouTubeUrl } from '../services/video/youtube';
import { persistVerificationEvent } from '../services/firebase/firestore';
import { currentUid } from '../services/firebase/auth';
import { speakTextLocally, stopSpeakingLocally } from '../services/speech';
import { useVoiceCommand } from '../contexts/VoiceCommandContext';
import { useCloudQueue } from '../contexts/CloudQueueContext';
import { extractSharedYouTubeUrl } from '../lib/capacitorBridge';
import {
  saveInputMode,
  loadInputMode,
  saveInputText,
  loadInputText,
  saveYouTubeUrl,
  loadYouTubeUrl,
  saveAnalysis,
  loadAnalysis,
  saveImageState,
  loadImageState,
  saveVideoState,
  loadVideoState,
  clearPersistedLink,
  clearPersistedVideo,
  clearPersistedImage,
  clearPersistedText,
  clearAllPersistedState,
} from '../services/storage/claimLabPersistence';
import { ClaimResult } from '../types';
import { translations, Language } from '../i18n/translations';

interface ClaimLabProps {
  onSelectClaimForBelief: (claimText: string, evidenceExcerpt: string) => void;
  lang?: Language;
  sharedInput?: string | null;
  onConsumeSharedInput?: () => void;
}

export const ClaimLab: React.FC<ClaimLabProps> = ({
  onSelectClaimForBelief,
  lang = 'en',
  sharedInput,
  onConsumeSharedInput,
}) => {
  const t = translations[lang].claimLab;
  const sampleForwards = translations[lang].sampleForwards;

  const [inputMode, setInputMode] = useState<'text' | 'image' | 'video' | 'youtube'>(() => loadInputMode() || 'text');
  const [inputText, setInputText] = useState<string>(() => loadInputText() ?? sampleForwards[0].text);
  
  // Synchronize sample when language switches ONLY if user hasn't typed/saved custom text
  useEffect(() => {
    const saved = loadInputText();
    if (!saved) {
      setInputText(sampleForwards[0].text);
    }
  }, [lang]);

  // Image, Video & YouTube upload state
  const [selectedImage, setSelectedImage] = useState<{ base64: string; mimeType: string; previewUrl: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedVideo, setSelectedVideo] = useState<{ file: File; previewUrl: string; sizeMb: string } | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [compressionProgress, setCompressionProgress] = useState<{ percent: number; stage: 'loading' | 'compressing' } | null>(null);
  const [compressionStats, setCompressionStats] = useState<{ originalMb: string; compressedMb: string } | null>(null);

  const [youtubeUrlInput, setYoutubeUrlInput] = useState<string>(() => loadYouTubeUrl() ?? '');
  const [parsedYouTube, setParsedYouTube] = useState<ParsedYouTubeUrl | null>(() => {
    const savedYt = loadYouTubeUrl();
    return savedYt ? parseYouTubeUrl(savedYt) : null;
  });
  const [youtubeDurationSec, setYoutubeDurationSec] = useState<number | null>(null);
  const [isCheckingDuration, setIsCheckingDuration] = useState(false);

  const [hasConsented, setHasConsented] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [speakingTarget, setSpeakingTarget] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{
    claims: Array<{ id: string; text: string; excerpt: string; safetyFlag: boolean; result: ClaimResult }>;
    overallSummary: string;
  } | null>(() => loadAnalysis());
  const analysisLangRef = useRef<Language>(lang);
  const [error, setError] = useState<string | null>(null);

  // Restore persistent media blobs (images and videos) and verify duration on mount
  useEffect(() => {
    loadImageState().then((img) => {
      if (img) setSelectedImage(img);
    });
    loadVideoState().then((vid) => {
      if (vid) setSelectedVideo(vid);
    });
    const savedYt = loadYouTubeUrl();
    if (savedYt) {
      const parsed = parseYouTubeUrl(savedYt);
      if (parsed) {
        getYouTubeDurationSeconds(parsed.videoId).then((d) => setYoutubeDurationSec(d));
      }
    }
  }, []);

  // Synchronize analysis state to persistent storage
  useEffect(() => {
    saveAnalysis(analysis);
  }, [analysis]);

  // Translate existing results when user toggles the navbar language
  useEffect(() => {
    stopSpeakingLocally();
    setSpeakingTarget(null);
    if (!analysis || analysisLangRef.current === lang) return;

    let cancelled = false;
    const targetLang = lang;
    analysisLangRef.current = targetLang;
    setIsLoading(true);
    translateAnalysisResult(analysis, targetLang)
      .then((translated) => {
        if (!cancelled) {
          setAnalysis(translated);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lang]);

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      stopSpeakingLocally();
    };
  }, []);

  // ── Offline / Cloud Queue integration ─────────────────────────────────────
  const { isOffline, queuedJobs, enqueueCloudJob, removeQueuedJob, clearCompletedJobs, latestCompletedJob } = useCloudQueue();
  const [queueNotice, setQueueNotice] = useState<string | null>(null);
  const lastHandledCompletedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      latestCompletedJob &&
      latestCompletedJob.status === 'completed' &&
      latestCompletedJob.result &&
      latestCompletedJob.id !== lastHandledCompletedIdRef.current
    ) {
      lastHandledCompletedIdRef.current = latestCompletedJob.id;
      analysisLangRef.current = latestCompletedJob.lang;
      setAnalysis(latestCompletedJob.result);
      setQueueNotice(
        lang === 'hi'
          ? `कतारबद्ध "${latestCompletedJob.label}" क्लाउड से सत्यापित हो गया!`
          : `Queued item "${latestCompletedJob.label}" has been verified in the cloud!`
      );
    }
  }, [latestCompletedJob, lang]);

  // ── Voice command integration ──────────────────────────────────────────────
  const { registerHandler, setAppContext } = useVoiceCommand();

  useEffect(() => {
    setAppContext({
      claimLabMode: inputMode,
      currentAnalysis: analysis
        ? {
            overallSummary: analysis.overallSummary,
            claims: analysis.claims.map((c) => ({
              text: c.text,
              verdict: c.result.verdict,
              rationale: c.result.rationale,
              caveat: c.result.caveat,
              nextStep: c.result.nextStep,
            })),
          }
        : null,
    });
  }, [inputMode, analysis, setAppContext]);

  const formatAnalysisForSpeech = useCallback(
    (
      result: {
        claims: Array<{ id: string; text: string; excerpt: string; safetyFlag: boolean; result: ClaimResult }>;
        overallSummary: string;
      } | null
    ): string => {
      if (!result) {
        return lang === 'hi'
          ? 'जाँच पूरी नहीं हो सकी। कृपया स्क्रीन पर त्रुटि देखें।'
          : 'Verification could not be completed. Please check the message on screen.';
      }
      const claimsText = result.claims
        .slice(0, 2)
        .map((c, i) => {
          const prefix = lang === 'hi' ? `दावा ${i + 1}` : `Claim ${i + 1}`;
          const parts = [
            `${prefix}: ${c.text}`,
            c.result.rationale,
            c.result.caveat,
            c.result.nextStep,
          ].filter(Boolean);
          return parts.join('. ');
        })
        .join('. ');
      return `${result.overallSummary}. ${claimsText}`;
    },
    [lang]
  );

  const runAnalysis = useCallback(
    async (overrides?: {
      mode?: 'text' | 'image' | 'video' | 'youtube';
      youtube?: ParsedYouTubeUrl;
      text?: string;
      consent?: boolean;
    }) => {
      const mode = overrides?.mode ?? inputMode;
      const yt = overrides?.youtube ?? parsedYouTube;
      const textVal = overrides?.text ?? inputText;
      const consented = overrides?.consent ?? hasConsented;

      if (mode === 'text' && !textVal.trim()) return null;
      if (mode === 'image' && !selectedImage) return null;
      if (mode === 'video' && !selectedVideo) return null;
      if (mode === 'youtube' && !yt) return null;
      if (mode === 'youtube' && overrides?.youtube === undefined && youtubeDurationSec !== null && youtubeDurationSec > MAX_YOUTUBE_DURATION_SEC) {
        return null;
      }

      if (!consented) {
        alert(t.privacyCheckDesc);
        return null;
      }

      setError(null);
      setQueueNotice(null);
      setCompressionProgress(null);
      stopSpeakingLocally();
      setSpeakingTarget(null);

      // In Offline / On-Device Only mode, multimodal cloud-only jobs are queued locally
      if (isOffline && mode !== 'text') {
        if (mode === 'youtube' && yt) {
          enqueueCloudJob({
            type: 'youtube',
            label: yt.canonicalUrl,
            lang,
            payload: { type: 'youtube', canonicalUrl: yt.canonicalUrl, videoId: yt.videoId },
          });
        } else if (mode === 'image' && selectedImage) {
          enqueueCloudJob({
            type: 'image',
            label: lang === 'hi' ? 'अपलोड किया गया स्क्रीनशॉट' : 'Uploaded Screenshot',
            lang,
            payload: { type: 'image', base64: selectedImage.base64, mimeType: selectedImage.mimeType },
          });
        } else if (mode === 'video' && selectedVideo) {
          enqueueCloudJob({
            type: 'video',
            label: selectedVideo.file.name,
            lang,
            payload: { type: 'video', file: selectedVideo.file },
          });
        }
        setQueueNotice(
          lang === 'hi'
            ? 'ऑन-डिवाइस मोड सक्रिय है: यह आइटम स्थानीय कतार (Queue) में सहेजा गया है और जब आप क्लाउड मोड चालू करेंगे तब अपने आप सत्यापित होगा।'
            : 'On-Device Only mode is active: saved to your local Cloud Queue. It will not reach the server until you switch back to Cloud mode.'
        );
        return null;
      }

      setIsLoading(true);

      try {
        let result;
        if (mode === 'youtube' && yt) {
          result = await verifyPublicYouTubeCloud(yt.canonicalUrl, lang);
        } else if (mode === 'video' && selectedVideo) {
          const compressed = await compressVideoForAI(selectedVideo.file, (percent, stage) => {
            setCompressionProgress({ percent, stage });
          });
          setCompressionStats({
            originalMb: (compressed.originalBytes / (1024 * 1024)).toFixed(2),
            compressedMb: (compressed.compressedBytes / (1024 * 1024)).toFixed(2),
          });
          setCompressionProgress(null);
          result = await verifyPublicVideoCloud(compressed.base64, compressed.mimeType, undefined, lang);
        } else if (mode === 'image' && selectedImage) {
          result = await verifyPublicImageCloud(selectedImage.base64, selectedImage.mimeType, undefined, lang);
        } else {
          result = await verifyPublicClaimsCloud(textVal, lang);
        }
        analysisLangRef.current = lang;
        setAnalysis(result);
        if (result?.claims) {
          result.claims.forEach((c) => {
            persistVerificationEvent(c.result.verdict, isOffline ? 'ONLY_ON_DEVICE' : 'ONLY_IN_CLOUD', currentUid()).catch(() => {});
          });
        }
        return result;
      } catch (err: any) {
        setCompressionProgress(null);
        setError(err.message || "Failed to analyze claim. Please check your internet connection.");
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [inputMode, parsedYouTube, inputText, hasConsented, selectedImage, selectedVideo, youtubeDurationSec, t.privacyCheckDesc, lang, isOffline, enqueueCloudJob]
  );

  const voiceVerifyYouTube = useCallback(async (payload?: string, _source?: string): Promise<string> => {
    // Switch to youtube tab and grant consent
    setInputMode('youtube');
    setHasConsented(true);
    setError(null);

    let url = '';

    // Always prioritize live clipboard text so hallucinated/stale URLs are never pasted
    try {
      const clip = (await navigator.clipboard.readText()).trim();
      if (clip) url = clip;
    } catch {
      if (payload?.trim()) {
        url = payload.trim();
      } else {
        return lang === 'hi'
          ? 'क्लिपबोर्ड पढ़ा नहीं जा सका। कृपया ब्राउज़र को क्लिपबोर्ड अनुमति दें या लिंक कॉपी करें।'
          : 'I could not access your clipboard. Please allow clipboard permission in your browser.';
      }
    }

    if (!url && payload?.trim()) {
      url = payload.trim();
    }

    if (!url) {
      return lang === 'hi'
        ? 'आपके क्लिपबोर्ड में कोई YouTube लिंक नहीं मिला। कृपया लिंक कॉपी करके फिर बोलें।'
        : 'Your clipboard looks empty. Please copy a YouTube link and ask me again.';
    }

    const parsed = parseYouTubeUrl(url);
    if (!parsed) {
      return lang === 'hi'
        ? 'यह एक मान्य YouTube लिंक नहीं लग रहा है। कृपया फिर से प्रयास करें।'
        : 'That does not look like a valid YouTube URL. Please try again.';
    }

    setYoutubeUrlInput(url);
    setParsedYouTube(parsed);

    // Check duration
    setIsCheckingDuration(true);
    try {
      const dur = await getYouTubeDurationSeconds(parsed.videoId);
      setYoutubeDurationSec(dur);
      setIsCheckingDuration(false);
      if (dur !== null && dur > MAX_YOUTUBE_DURATION_SEC) {
        return lang === 'hi'
          ? `यह वीडियो ${formatDuration(dur)} लंबा है। VeriWell केवल 1 मिनट तक के वीडियो की जाँच करता है।`
          : `That video is ${formatDuration(dur)} long. VeriWell only checks videos up to 1 minute. Please use a shorter clip.`;
      }
    } catch {
      setIsCheckingDuration(false);
    }

    // Auto-click Verify (or queue if in On-Device Only mode)
    const result = await runAnalysis({ mode: 'youtube', youtube: parsed, consent: true });
    if (isOffline && !result) {
      return lang === 'hi'
        ? 'ऑन-डिवाइस मोड सक्रिय है, इसलिए मैंने आपका YouTube लिंक स्थानीय कतार में जोड़ दिया है। क्लाउड मोड चालू होते ही इसकी जाँच हो जाएगी।'
        : 'You are in On-Device Only mode, so I added your YouTube link to the local queue. It will verify automatically as soon as you switch back to Cloud mode.';
    }
    return formatAnalysisForSpeech(result);
  }, [lang, isOffline, runAnalysis, formatAnalysisForSpeech]);

  const voiceVerifyText = useCallback(async (payload?: string, source?: string): Promise<string> => {
    setInputMode('text');
    setHasConsented(true);
    setError(null);

    let claimText = payload ?? '';
    if (!claimText && source === 'clipboard') {
      try {
        claimText = (await navigator.clipboard.readText()).trim();
      } catch {
        // fall through to existing inputText or prompt
      }
    }

    if (claimText) {
      setInputText(claimText);
      const result = await runAnalysis({ mode: 'text', text: claimText, consent: true });
      return formatAnalysisForSpeech(result);
    }

    return lang === 'hi'
      ? 'टेक्स्ट टैब खुल गया है। कृपया अपना स्वास्थ्य दावा लिखें या पेस्ट करें।'
      : 'Text claim tab is open. Please type or paste the health claim to verify.';
  }, [lang, runAnalysis, formatAnalysisForSpeech]);


  // ──────────────────────────────────────────────────────────────────────────

  const handleToggleSpeech = () => {
    if (speakingTarget === 'summary') {
      stopSpeakingLocally();
      setSpeakingTarget(null);
    } else if (analysis) {
      const claimsText = analysis.claims
        .map((c, i) => `${lang === 'hi' ? `दावा ${i + 1}` : `Claim ${i + 1}`}: ${c.text}. ${c.result.rationale}`)
        .join('. ');
      const fullText = `${analysis.overallSummary}. ${claimsText}`;
      speakTextLocally(
        fullText,
        () => setSpeakingTarget('summary'),
        () => setSpeakingTarget(null),
        lang === 'hi' ? 'hi-IN' : 'en-US'
      );
    }
  };

  const handleToggleClaimSpeech = (claim: { id: string; text: string; result: ClaimResult }) => {
    if (speakingTarget === claim.id) {
      stopSpeakingLocally();
      setSpeakingTarget(null);
    } else {
      const parts = [
        claim.text,
        claim.result.rationale,
        claim.result.caveat ? `${t.clinicalNuance} ${claim.result.caveat}` : '',
        claim.result.nextStep ? `${t.safeNextStep} ${claim.result.nextStep}` : '',
      ].filter(Boolean);
      speakTextLocally(
        parts.join('. '),
        () => setSpeakingTarget(claim.id),
        () => setSpeakingTarget(null),
        lang === 'hi' ? 'hi-IN' : 'en-US'
      );
    }
  };

  const handleModeChange = (mode: 'text' | 'image' | 'video' | 'youtube') => {
    setInputMode(mode);
    saveInputMode(mode);
  };

  const handleTextChange = (val: string) => {
    setInputText(val);
    saveInputText(val);
  };

  const handleClearText = useCallback(() => {
    setInputText('');
    clearPersistedText();
    if (inputMode === 'text') {
      setAnalysis(null);
      saveAnalysis(null);
    }
  }, [inputMode]);

  const handleClearImage = useCallback(async () => {
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    await clearPersistedImage();
    if (inputMode === 'image') {
      setAnalysis(null);
      saveAnalysis(null);
    }
  }, [inputMode]);

  const handleClearVideo = useCallback(async () => {
    setSelectedVideo(null);
    setCompressionStats(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
    await clearPersistedVideo();
    if (inputMode === 'video') {
      setAnalysis(null);
      saveAnalysis(null);
    }
  }, [inputMode]);

  const handleClearLink = useCallback(() => {
    setYoutubeUrlInput('');
    setParsedYouTube(null);
    setYoutubeDurationSec(null);
    clearPersistedLink();
    if (inputMode === 'youtube') {
      setAnalysis(null);
      saveAnalysis(null);
    }
  }, [inputMode]);

  const handleClearAll = useCallback(async () => {
    setInputText('');
    setSelectedImage(null);
    setSelectedVideo(null);
    setYoutubeUrlInput('');
    setParsedYouTube(null);
    setYoutubeDurationSec(null);
    setAnalysis(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
    await clearAllPersistedState();
  }, []);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload a valid image file (PNG, JPG, or WEBP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      setSelectedImage({
        base64: base64Data,
        mimeType: file.type,
        previewUrl: URL.createObjectURL(file),
      });
      setAnalysis(null);
      saveAnalysis(null);
      void saveImageState({ base64: base64Data, mimeType: file.type });
    };
    reader.readAsDataURL(file);
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov)$/i.test(file.name)) {
      setError(
        lang === 'hi'
          ? 'कृपया एक मान्य वीडियो फ़ाइल (MP4, WebM, MOV) अपलोड करें।'
          : 'Please upload a valid video file (MP4, WebM, or MOV).'
      );
      return;
    }

    if (file.size > 60 * 1024 * 1024) {
      setError(
        lang === 'hi'
          ? 'कृपया 60 MB से कम आकार का वीडियो अपलोड करें।'
          : 'Please upload a video clip under 60 MB.'
      );
      return;
    }

    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    setError(null);
    setAnalysis(null);
    saveAnalysis(null);
    setCompressionStats(null);
    setSelectedVideo({
      file,
      previewUrl: URL.createObjectURL(file),
      sizeMb,
    });
    void saveVideoState(file, sizeMb);
  };

  const handleYouTubeInputChange = async (value: string) => {
    setYoutubeUrlInput(value);
    saveYouTubeUrl(value);
    setAnalysis(null);
    saveAnalysis(null);
    setError(null);
    setYoutubeDurationSec(null);

    const parsed = parseYouTubeUrl(value);
    setParsedYouTube(parsed);

    if (!parsed) {
      clearPersistedLink();
      return;
    }

    setIsCheckingDuration(true);
    const dur = await getYouTubeDurationSeconds(parsed.videoId);
    setYoutubeDurationSec(dur);
    setIsCheckingDuration(false);

    if (dur !== null && dur > MAX_YOUTUBE_DURATION_SEC) {
      setError(
        lang === 'hi'
          ? `यह वीडियो ${formatDuration(dur)} लंबा है। केवल 1 मिनट (1:00) तक के YouTube Shorts या वीडियो ही समर्थित हैं।`
          : `This video is ${formatDuration(dur)} long. Only YouTube Shorts or videos up to 1 minute (1:00) are allowed.`
      );
    }
  };

  useEffect(() => {
    const unregister = registerHandler(
      [
        'verify_youtube',
        'verify_text',
        'verify_image',
        'verify_video',
        'clear_link',
        'clear_video',
        'clear_image',
        'clear_text',
        'clear_all',
      ],
      async (cmd) => {
        switch (cmd.action) {
          case 'verify_youtube':
            return voiceVerifyYouTube(cmd.payload, cmd.source);
          case 'verify_text':
            return voiceVerifyText(cmd.payload, cmd.source);
          case 'verify_image':
            setInputMode('image');
            saveInputMode('image');
            setHasConsented(true);
            return lang === 'hi'
              ? 'इमेज टैब खुल गया है। कृपया स्क्रीनशॉट अपलोड करें।'
              : 'Image tab opened. Please upload a screenshot and click Verify.';
          case 'verify_video':
            setInputMode('video');
            saveInputMode('video');
            setHasConsented(true);
            return lang === 'hi'
              ? 'वीडियो टैब खुल गया है। कृपया अपनी वीडियो फ़ाइल अपलोड करें।'
              : 'Video tab opened. Please upload your video file.';
          case 'clear_video':
            await handleClearVideo();
            return lang === 'hi'
              ? 'वीडियो यहाँ से हटा दिया गया है।'
              : 'The video has been removed from here.';
          case 'clear_image':
            await handleClearImage();
            return lang === 'hi'
              ? 'स्क्रीनशॉट हटा दिया गया है।'
              : 'The screenshot has been removed.';
          case 'clear_link':
            handleClearLink();
            return lang === 'hi'
              ? 'यूट्यूब लिंक हटा दिया गया है।'
              : 'The YouTube link has been cleared.';
          case 'clear_text':
            handleClearText();
            return lang === 'hi'
              ? 'टेक्स्ट साफ़ कर दिया गया है।'
              : 'The text has been cleared.';
          case 'clear_all':
            await handleClearAll();
            return lang === 'hi'
              ? 'सभी इनपुट और डेटा साफ़ कर दिए गए हैं।'
              : 'All inputs and saved items have been cleared.';
          default:
            return null;
        }
      }
    );
    return () => unregister();
  }, [
    registerHandler,
    voiceVerifyYouTube,
    voiceVerifyText,
    handleClearVideo,
    handleClearImage,
    handleClearLink,
    handleClearText,
    handleClearAll,
    lang,
  ]);

  // Auto-populate YouTube / Shorts or Text tab when launched from Android Share Sheet
  useEffect(() => {
    if (!sharedInput) return;
    const ytUrl = extractSharedYouTubeUrl(sharedInput);
    if (ytUrl) {
      setInputMode('youtube');
      setHasConsented(true);
      void handleYouTubeInputChange(ytUrl);
    } else {
      setInputMode('text');
      setHasConsented(true);
      setInputText(sharedInput);
    }
    onConsumeSharedInput?.();
  }, [sharedInput]);

  const handleAnalyze = () => {
    void runAnalysis();
  };

  const getVerdictBadge = (verdict: string) => {
    switch (verdict) {
      case 'contradicted':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> {t.verdicts.contradicted}
          </span>
        );
      case 'misleading':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> {t.verdicts.misleading}
          </span>
        );
      case 'supported':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {t.verdicts.supported}
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" /> {t.verdicts.insufficient}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 w-full max-w-6xl mx-auto">
      {/* Intro banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-forest-900 text-white rounded-xl border border-forest-950/20 shadow-sm mt-1">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="space-y-1">
            <h2 className="heading-xl">{t.title}</h2>
            <p className="body-base">
              {t.description}
            </p>
          </div>
        </div>

        {/* Quick sample chips */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="eyebrow mb-2">{t.trySample}</div>
          <div className="flex flex-wrap gap-2">
            {sampleForwards.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  handleTextChange(s.text);
                  setAnalysis(null);
                  saveAnalysis(null);
                }}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-slate-50 transition-colors shadow-subtle"
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Offline / On-Device Mode Status Banner */}
      {isOffline && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-subtle">
          <div className="flex items-start gap-3">
            <WifiOff className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-0.5">
              <div className="font-bold">
                {lang === 'hi'
                  ? 'ऑफलाइन / ऑन-डिवाइस मोड सक्रिय है'
                  : 'Offline / On-Device Only Mode Active'}
              </div>
              <p className="text-amber-900 leading-relaxed">
                {lang === 'hi'
                  ? 'टेक्स्ट फॉरवर्ड, बिलीफ इंजन, और फैमिली ब्रिज स्थानीय रूप से (0 KB क्लाउड) चलते हैं। इमेज, वीडियो और YouTube Shorts स्थानीय कतार (Queue) में सहेजे जाते हैं और क्लाउड मोड चालू होने पर सर्वर पर जाएंगे।'
                  : 'Text Forward, Belief Engine, and Family Bridge run 100% locally on-device. Screenshot, Video, and YouTube Shorts submissions are queued locally and will not reach the server until Cloud mode is restored.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOfflineSimulation(false)}
            className="px-3.5 py-2 rounded-xl bg-amber-900 text-white text-xs font-semibold hover:bg-amber-950 transition-colors flex items-center gap-1.5 flex-shrink-0 self-start sm:self-center"
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'क्लाउड मोड चालू करें' : 'Switch to Cloud Mode'}</span>
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card">
        {/* Input Mode Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-plum-100">
          <label className="text-sm font-semibold text-plum-950">
            {t.inputFormat}
          </label>
          <div className="flex flex-wrap items-center gap-1 bg-plum-50 p-1 rounded-xl border border-plum-200/80 text-xs font-medium">
            <button
              type="button"
              onClick={() => handleModeChange('text')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'text' ? 'bg-plum-950 text-white shadow-sm font-semibold' : 'text-plum-700 hover:text-plum-950'
              }`}
            >
              <Type className="w-3.5 h-3.5" /> {t.textMode}
              {isOffline && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[9px] font-bold">
                  {lang === 'hi' ? 'लोकल' : 'Local'}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('image')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'image' ? 'bg-plum-950 text-white shadow-sm font-semibold' : 'text-plum-700 hover:text-plum-950'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" /> {t.imageMode}
              {isOffline && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold">
                  {lang === 'hi' ? 'क्लाउड' : 'Queue'}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('video')}
              style={inputMode === 'video' ? { backgroundColor: '#C026D3', color: '#FFFFFF' } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'video' ? 'shadow-sm font-semibold' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Video className="w-3.5 h-3.5" /> {lang === 'hi' ? 'वीडियो (.mp4)' : 'Video (.mp4)'}
              {isOffline && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold">
                  {lang === 'hi' ? 'क्लाउड' : 'Queue'}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('youtube')}
              style={inputMode === 'youtube' ? { backgroundColor: '#DC2626', color: '#FFFFFF' } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'youtube' ? 'shadow-sm font-semibold' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Youtube className="w-3.5 h-3.5" /> {lang === 'hi' ? 'YouTube / Shorts' : 'YouTube / Shorts'}
              {isOffline && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold">
                  {lang === 'hi' ? 'क्लाउड' : 'Queue'}
                </span>
              )}
            </button>
          </div>
        </div>

        {inputMode === 'text' ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                {lang === 'hi' ? 'फॉरवर्ड किया गया स्वास्थ्य संदेश:' : 'Forwarded health message:'}
              </span>
              {inputText.trim() && (
                <button
                  type="button"
                  onClick={handleClearText}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 transition-colors font-medium px-2 py-0.5 rounded-md hover:bg-rose-50"
                  title={lang === 'hi' ? 'टेक्स्ट साफ़ करें' : 'Clear text'}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'साफ़ करें' : 'Clear'}</span>
                </button>
              )}
            </div>
            <textarea
              rows={5}
              value={inputText}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder={t.textPlaceholder}
              className="w-full rounded-xl border border-plum-200 p-4 text-plum-950 focus:outline-none focus:ring-2 focus:ring-magenta-400/40 text-sm leading-relaxed font-normal bg-white shadow-subtle"
            />
          </div>
        ) : inputMode === 'image' ? (
          <div className="space-y-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageFileChange}
              accept="image/*"
              className="hidden"
            />
            
            {selectedImage ? (
              <div className="relative rounded-xl border border-plum-200 p-4 bg-plum-50/40 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/95 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/90 shadow-sm transition-all z-10"
                  title={lang === 'hi' ? 'स्क्रीनशॉट हटाएँ' : 'Remove screenshot'}
                >
                  <X className="w-4 h-4" />
                </button>
                <img
                  src={selectedImage.previewUrl}
                  alt="Uploaded forwarded claim screenshot"
                  className="max-h-64 rounded-lg object-contain border border-plum-200 shadow-sm"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-magenta-600 font-semibold underline hover:text-magenta-700"
                  >
                    {t.changeScreenshot}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="text-xs text-rose-600 font-semibold underline hover:text-rose-700"
                  >
                    {lang === 'hi' ? 'हटाएँ' : 'Remove'}
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-plum-200 rounded-xl p-8 text-center cursor-pointer hover:border-magenta-400 bg-plum-50/30 transition-colors space-y-2"
              >
                <Upload className="w-8 h-8 text-plum-400 mx-auto" />
                <div className="text-sm font-semibold text-plum-900">
                  {t.uploadTitle}
                </div>
                <div className="text-xs text-plum-600">
                  {t.uploadSubtitle}
                </div>
              </div>
            )}
          </div>
        ) : inputMode === 'video' ? (
          <div className="space-y-3">
            <input
              type="file"
              ref={videoInputRef}
              onChange={handleVideoFileChange}
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
            />

            {selectedVideo ? (
              <div className="relative rounded-xl border border-plum-200 p-4 bg-plum-50/40 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleClearVideo}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/95 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/90 shadow-sm transition-all z-10"
                  title={lang === 'hi' ? 'वीडियो हटाएँ' : 'Remove video'}
                >
                  <X className="w-4 h-4" />
                </button>
                <video
                  src={selectedVideo.previewUrl}
                  controls
                  className="max-h-72 w-full max-w-xl rounded-lg border border-plum-200 bg-black shadow-sm"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-plum-200 text-plum-800 font-semibold">
                    {selectedVideo.file.name} ({selectedVideo.sizeMb} MB)
                  </span>
                  {compressionStats && (
                    <span className="px-2.5 py-0.5 rounded-full bg-lime-100 border border-lime-300 text-plum-950 font-semibold">
                      {lang === 'hi'
                        ? `संपीड़ित: ${compressionStats.originalMb} MB → ${compressionStats.compressedMb} MB`
                        : `Compressed: ${compressionStats.originalMb} MB → ${compressionStats.compressedMb} MB`}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="text-xs text-magenta-600 font-semibold underline hover:text-magenta-700 ml-1"
                  >
                    {lang === 'hi' ? 'वीडियो बदलें' : 'Change Video'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearVideo}
                    className="text-xs text-rose-600 font-semibold underline hover:text-rose-700 ml-2"
                  >
                    {lang === 'hi' ? 'हटाएँ' : 'Remove'}
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => videoInputRef.current?.click()}
                className="border-2 border-dashed border-plum-200 rounded-xl p-8 text-center cursor-pointer hover:border-magenta-400 bg-plum-50/30 transition-colors space-y-2"
              >
                <Video className="w-8 h-8 text-magenta-500 mx-auto" />
                <div className="text-sm font-semibold text-plum-950">
                  {lang === 'hi'
                    ? 'व्हाट्सएप स्वास्थ्य वीडियो (.mp4) अपलोड करें'
                    : 'Upload Viral Health Video (.mp4, .webm)'}
                </div>
                <div className="text-xs text-plum-600 max-w-md mx-auto">
                  {lang === 'hi'
                    ? 'ब्राउज़र में सिंगल-थ्रेड FFmpeg द्वारा 1fps + 480p पर स्वचालित रूप से संपीड़ित (न्यूनतम टोकन खर्च)।'
                    : 'Auto-compressed in-browser via single-thread FFmpeg (1fps, 480p, 32kbps audio) for minimal token usage.'}
                </div>
              </div>
            )}

            {compressionProgress && (
              <div className="p-3.5 rounded-xl bg-lime-50 border border-lime-300 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-plum-950">
                  <span>
                    {compressionProgress.stage === 'loading'
                      ? (lang === 'hi' ? 'FFmpeg लोड हो रहा है...' : 'Loading single-thread FFmpeg...')
                      : (lang === 'hi' ? 'कम-टोकन वीडियो संपीड़न जारी है...' : 'Compressing video (1fps, 480p) for minimal tokens...')}
                  </span>
                  <span>{compressionProgress.percent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white border border-lime-300 overflow-hidden">
                  <div
                    className="h-full bg-lime-500 transition-all duration-200"
                    style={{ width: `${compressionProgress.percent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 block">
                  {lang === 'hi'
                    ? 'YouTube या YouTube Shorts लिंक पेस्ट करें (अधिकतम 1 मिनट):'
                    : 'Paste a public YouTube or Shorts link (1 minute max):'}
                </label>
                {youtubeUrlInput && (
                  <button
                    type="button"
                    onClick={handleClearLink}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 transition-colors font-medium px-2 py-0.5 rounded-md hover:bg-rose-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'लिंक हटाएँ' : 'Clear Link'}</span>
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type="url"
                  value={youtubeUrlInput}
                  onChange={(e) => handleYouTubeInputChange(e.target.value)}
                  placeholder="https://youtube.com/shorts/... or https://youtu.be/..."
                  className="w-full rounded-xl border border-slate-300 pl-4 pr-10 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/30 text-sm bg-white shadow-subtle"
                />
                {youtubeUrlInput && (
                  <button
                    type="button"
                    onClick={handleClearLink}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title={lang === 'hi' ? 'लिंक हटाएँ' : 'Clear link'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {youtubeUrlInput.trim() && !parsedYouTube && (
              <p className="text-xs text-rose-700 font-medium">
                {lang === 'hi'
                  ? 'कृपया एक मान्य YouTube या YouTube Shorts URL दर्ज करें।'
                  : 'Please enter a valid YouTube or YouTube Shorts URL.'}
              </p>
            )}

            {parsedYouTube && (
              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-3 relative">
                <button
                  type="button"
                  onClick={handleClearLink}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/95 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/90 shadow-sm transition-all z-10"
                  title={lang === 'hi' ? 'लिंक हटाएँ' : 'Remove link'}
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="aspect-video w-full max-w-xl mx-auto rounded-lg overflow-hidden border border-slate-200 bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${parsedYouTube.videoId}`}
                    title="YouTube video preview"
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                  {isCheckingDuration ? (
                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 font-medium flex items-center gap-1.5">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      {lang === 'hi' ? 'अवधि की जांच हो रही है...' : 'Checking video duration...'}
                    </span>
                  ) : youtubeDurationSec !== null && youtubeDurationSec > MAX_YOUTUBE_DURATION_SEC ? (
                    <span className="px-3 py-1 rounded-full bg-rose-100 border border-rose-300 text-rose-900 font-semibold">
                      {formatDuration(youtubeDurationSec)} — {lang === 'hi' ? '1 मिनट से अधिक (अमान्य)' : 'Exceeds 1:00 max limit'}
                    </span>
                  ) : youtubeDurationSec !== null ? (
                    <span className="px-3 py-1 rounded-full bg-lime-100 border border-lime-300 text-slate-900 font-semibold">
                      {formatDuration(youtubeDurationSec)} / 1:00 max · {lang === 'hi' ? 'तैयार' : 'Ready'}
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                      {lang === 'hi' ? 'अधिकतम 1 मिनट (00:00–01:00) विश्लेषित होगा' : 'Capped to first 1:00 (00:00–01:00)'}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleClearLink}
                    className="text-xs text-rose-600 font-semibold underline hover:text-rose-700 ml-2"
                  >
                    {lang === 'hi' ? 'हटाएँ' : 'Remove'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Privacy consent checkbox */}
        <div className="p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex items-start gap-3">
          <input
            id="consent-checkbox"
            type="checkbox"
            checked={hasConsented}
            onChange={(e) => setHasConsented(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <label htmlFor="consent-checkbox" className="text-xs text-slate-700 leading-relaxed cursor-pointer">
            <span className="font-bold text-slate-900">{t.privacyCheckTitle} </span>
            {t.privacyCheckDesc}
          </label>
        </div>

        {/* Action button */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={
              isLoading ||
              !hasConsented ||
              (inputMode === 'text' && !inputText.trim()) ||
              (inputMode === 'image' && !selectedImage) ||
              (inputMode === 'video' && !selectedVideo) ||
              (inputMode === 'youtube' && (!parsedYouTube || isCheckingDuration || (youtubeDurationSec !== null && youtubeDurationSec > MAX_YOUTUBE_DURATION_SEC)))
            }
            className="btn-pine inline-flex items-center gap-2 px-6 py-3 text-sm"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> {t.verifying}
              </>
            ) : isOffline && inputMode !== 'text' ? (
              <>
                <Clock className="w-4 h-4 text-amber-300" />
                {lang === 'hi' ? 'क्लाउड कतार (Queue) में जोड़ें' : 'Queue for Cloud Verification'}
              </>
            ) : isOffline && inputMode === 'text' ? (
              <>
                <Lock className="w-4 h-4 text-emerald-400" />
                {lang === 'hi' ? 'डिवाइस पर सत्यापित करें (ऑफलाइन)' : 'Verify Locally (On-Device)'}
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-400" /> {t.verifyButton}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Queue Notice */}
      {queueNotice && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 text-sm font-medium flex items-center gap-3 shadow-subtle">
          <Clock className="w-5 h-5 flex-shrink-0 text-amber-600" />
          <span>{queueNotice}</span>
        </div>
      )}

      {/* Pending Cloud Queue Panel */}
      {queuedJobs.length > 0 && (
        <div className="bg-white border border-plum-200 rounded-2xl p-5 space-y-3 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-plum-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-plum-950">
                {lang === 'hi' ? 'क्लाउड सत्यापन कतार (Queue)' : 'Cloud Verification Queue'}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-plum-100 text-plum-800 text-[11px] font-bold">
                {queuedJobs.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isOffline && queuedJobs.some((j) => j.status === 'queued') && (
                <button
                  type="button"
                  onClick={() => setOfflineSimulation(false)}
                  className="px-3 py-1 rounded-lg bg-plum-950 text-white text-xs font-semibold hover:bg-plum-900 transition-colors flex items-center gap-1.5"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'क्लाउड चालू करें और चलाएं' : 'Go Online & Process'}</span>
                </button>
              )}
              {queuedJobs.some((j) => j.status === 'completed' || j.status === 'error') && (
                <button
                  type="button"
                  onClick={clearCompletedJobs}
                  className="px-2.5 py-1 rounded-lg border border-plum-200 text-plum-600 hover:text-plum-950 text-xs font-medium"
                >
                  {lang === 'hi' ? 'पूर्ण हटाएं' : 'Clear Done'}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {queuedJobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-plum-50/70 border border-plum-100 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {job.type === 'youtube' ? (
                    <Youtube className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  ) : job.type === 'video' ? (
                    <Video className="w-4 h-4 text-fuchsia-600 flex-shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-plum-700 flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-plum-950 truncate max-w-[260px] sm:max-w-md">
                      {job.label}
                    </div>
                    <div className="text-[11px] text-plum-500">
                      {job.type.toUpperCase()} · {job.createdAt}
                      {job.error ? ` · ${job.error}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {job.status === 'queued' && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-semibold">
                      {lang === 'hi' ? 'क्लाउड की प्रतीक्षा' : 'Queued (Offline)'}
                    </span>
                  )}
                  {job.status === 'processing' && (
                    <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 border border-blue-300 font-semibold flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      {lang === 'hi' ? 'सत्यापित हो रहा है...' : 'Processing...'}
                    </span>
                  )}
                  {job.status === 'completed' && job.result && (
                    <button
                      type="button"
                      onClick={() => {
                        analysisLangRef.current = job.lang;
                        setAnalysis(job.result!);
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
                    >
                      {lang === 'hi' ? 'परिणाम देखें' : 'View Result'}
                    </button>
                  )}
                  {job.status === 'error' && (
                    <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300 font-semibold">
                      {lang === 'hi' ? 'त्रुटि' : 'Failed'}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeQueuedJob(job.id)}
                    className="p-1 rounded-lg text-plum-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Remove from queue"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-sm font-medium flex items-center gap-3 shadow-subtle">
          <XCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 animate-fade-in shadow-card">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                {isOffline
                  ? lang === 'hi'
                    ? 'ऑन-डिवाइस स्थानीय सत्यापन जारी है (0 KB क्लाउड)...'
                    : 'Verifying Locally On-Device (0 KB Cloud Egress)...'
                  : lang === 'hi'
                  ? 'क्लाउड AI सत्यापन जारी है...'
                  : 'Verifying Claims with Firebase Cloud AI...'}
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-xs font-mono font-bold ${
                isOffline
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-sky-50 text-sky-800 border-sky-200'
              }`}
            >
              {isOffline ? 'ONLY_ON_DEVICE' : 'ONLY_IN_CLOUD'}
            </span>
          </div>

          <div className="space-y-3">
            <div className="h-6 skeleton-shimmer rounded-lg w-3/4 border border-slate-200" />
            <div className="h-4 skeleton-shimmer rounded-lg w-full border border-slate-200" />
            <div className="h-4 skeleton-shimmer rounded-lg w-5/6 border border-slate-200" />
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="h-4 skeleton-shimmer rounded w-1/3" />
            <div className="h-3 skeleton-shimmer rounded w-full" />
            <div className="h-3 skeleton-shimmer rounded w-2/3" />
          </div>
        </div>
      )}

      {/* Results view */}
      {analysis && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-white border border-emerald-200 rounded-2xl p-6 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <h3 className="heading-md text-forest-950 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <span>{t.summaryTitle}</span>
              </h3>
              <button
                type="button"
                onClick={handleToggleSpeech}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1.5 shadow-subtle transition-all"
                title={lang === 'hi' ? 'क्लीनिकल रिपोर्ट को आवाज़ में सुनें' : 'Listen aloud to the clinical report'}
              >
                {speakingTarget === 'summary' ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                    <span>{lang === 'hi' ? 'आवाज़ रोकें' : 'Stop Narration'}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{lang === 'hi' ? 'ऑडियो सुनें (TTS)' : 'Listen Aloud (TTS)'}</span>
                  </>
                )}
              </button>
            </div>
            <p className="body-base text-slate-700 leading-relaxed font-normal">{analysis.overallSummary}</p>
          </div>

          <div className="space-y-4">
            <h3 className="heading-lg tracking-tight">{t.individualTitle} ({analysis.claims.length})</h3>
            
            {analysis.claims.map((claim) => (
              <div 
                key={claim.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card hover:shadow-card-hover transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="eyebrow text-slate-500">{t.extractedClaim}</span>
                    <span className="font-bold text-slate-900 text-sm">{claim.text}</span>
                  </div>
                  {getVerdictBadge(claim.result.verdict)}
                </div>

                {claim.safetyFlag && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-rose-900">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                    <span>{t.highRiskWarning}</span>
                  </div>
                )}

                <div className="space-y-2 text-sm">
                  {claim.excerpt && (
                    <div className="text-xs text-plum-800 bg-plum-50/70 px-3 py-2 rounded-lg border border-plum-100 font-medium">
                      "{claim.excerpt}"
                    </div>
                  )}
                  <div className="text-slate-700 leading-relaxed font-normal">
                    <span className="font-bold text-slate-900">{t.evidenceAssessment} </span>
                    {claim.result.rationale}
                  </div>

                  {claim.result.caveat && (
                    <div className="text-slate-700 text-xs italic bg-amber-50/70 p-3 rounded-xl border border-amber-200 font-normal">
                      <span className="font-bold not-italic text-amber-900">{t.clinicalNuance} </span>
                      {claim.result.caveat}
                    </div>
                  )}

                  <div className="text-slate-700 pt-1 font-normal">
                    <span className="font-bold text-slate-900">{t.safeNextStep} </span>
                    {claim.result.nextStep}
                  </div>
                </div>

                {/* Evidence citations */}
                {claim.result.evidenceIds.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-2 items-center text-xs">
                    <span className="text-slate-500 font-semibold">{t.sourcesCited}</span>
                    {claim.result.evidenceIds.map((id) => (
                      <span key={id} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[11px]">
                        {id}
                      </span>
                    ))}
                  </div>
                )}

                {/* Action buttons: TTS explanation + Explore in private Belief Engine */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleClaimSpeech(claim)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-magenta-700 hover:bg-magenta-50/50 text-xs font-semibold inline-flex items-center gap-1.5 shadow-subtle transition-all"
                  >
                    {speakingTarget === claim.id ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                        <span>{lang === 'hi' ? 'रोकें' : 'Stop Explanation'}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-magenta-600" />
                        <span>{lang === 'hi' ? 'व्याख्या सुनें (TTS)' : 'Listen to Explanation'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectClaimForBelief(claim.text, claim.result.rationale)}
                    className="btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-600" /> {t.discussInBelief}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
