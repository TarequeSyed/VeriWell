import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, ArrowRight, CheckCircle2, XCircle, HelpCircle, Sparkles, Lock, RefreshCw, Image as ImageIcon, Type, Upload, Volume2, VolumeX, Video, Youtube } from 'lucide-react';
import { verifyPublicClaimsCloud, verifyPublicImageCloud, verifyPublicVideoCloud, verifyPublicYouTubeCloud } from '../services/ai/router';
import { compressVideoForAI } from '../services/video/compressor';
import { parseYouTubeUrl, getYouTubeDurationSeconds, formatDuration, MAX_YOUTUBE_DURATION_SEC, ParsedYouTubeUrl } from '../services/video/youtube';
import { persistVerificationEvent } from '../services/firebase/firestore';
import { currentUid } from '../services/firebase/auth';
import { speakTextLocally, stopSpeakingLocally } from '../services/speech';
import { ClaimResult } from '../types';
import { translations, Language } from '../i18n/translations';

interface ClaimLabProps {
  onSelectClaimForBelief: (claimText: string, evidenceExcerpt: string) => void;
  lang?: Language;
}

export const ClaimLab: React.FC<ClaimLabProps> = ({ onSelectClaimForBelief, lang = 'en' }) => {
  const t = translations[lang].claimLab;
  const sampleForwards = translations[lang].sampleForwards;

  const [inputMode, setInputMode] = useState<'text' | 'image' | 'video' | 'youtube'>('text');
  const [inputText, setInputText] = useState(sampleForwards[0].text);
  
  // Synchronize sample when language switches
  useEffect(() => {
    setInputText(sampleForwards[0].text);
  }, [lang]);

  // Image, Video & YouTube upload state
  const [selectedImage, setSelectedImage] = useState<{ base64: string; mimeType: string; previewUrl: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedVideo, setSelectedVideo] = useState<{ file: File; previewUrl: string; sizeMb: string } | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [compressionProgress, setCompressionProgress] = useState<{ percent: number; stage: 'loading' | 'compressing' } | null>(null);
  const [compressionStats, setCompressionStats] = useState<{ originalMb: string; compressedMb: string } | null>(null);

  const [youtubeUrlInput, setYoutubeUrlInput] = useState('');
  const [parsedYouTube, setParsedYouTube] = useState<ParsedYouTubeUrl | null>(null);
  const [youtubeDurationSec, setYoutubeDurationSec] = useState<number | null>(null);
  const [isCheckingDuration, setIsCheckingDuration] = useState(false);

  const [hasConsented, setHasConsented] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [speakingTarget, setSpeakingTarget] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{
    claims: Array<{ id: string; text: string; excerpt: string; safetyFlag: boolean; result: ClaimResult }>;
    overallSummary: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      stopSpeakingLocally();
    };
  }, []);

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

    setError(null);
    setAnalysis(null);
    setCompressionStats(null);
    setSelectedVideo({
      file,
      previewUrl: URL.createObjectURL(file),
      sizeMb: (file.size / (1024 * 1024)).toFixed(2),
    });
  };

  const handleYouTubeInputChange = async (value: string) => {
    setYoutubeUrlInput(value);
    setAnalysis(null);
    setError(null);
    setYoutubeDurationSec(null);

    const parsed = parseYouTubeUrl(value);
    setParsedYouTube(parsed);

    if (!parsed) return;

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

  const handleAnalyze = async () => {
    if (inputMode === 'text' && !inputText.trim()) return;
    if (inputMode === 'image' && !selectedImage) return;
    if (inputMode === 'video' && !selectedVideo) return;
    if (inputMode === 'youtube' && !parsedYouTube) return;
    if (inputMode === 'youtube' && youtubeDurationSec !== null && youtubeDurationSec > MAX_YOUTUBE_DURATION_SEC) return;

    if (!hasConsented) {
      alert(t.privacyCheckDesc);
      return;
    }

    setIsLoading(true);
    setError(null);
    setCompressionProgress(null);
    stopSpeakingLocally();
    setSpeakingTarget(null);

    try {
      let result;
      if (inputMode === 'youtube' && parsedYouTube) {
        result = await verifyPublicYouTubeCloud(parsedYouTube.canonicalUrl, lang);
      } else if (inputMode === 'video' && selectedVideo) {
        const compressed = await compressVideoForAI(selectedVideo.file, (percent, stage) => {
          setCompressionProgress({ percent, stage });
        });
        setCompressionStats({
          originalMb: (compressed.originalBytes / (1024 * 1024)).toFixed(2),
          compressedMb: (compressed.compressedBytes / (1024 * 1024)).toFixed(2),
        });
        setCompressionProgress(null);
        result = await verifyPublicVideoCloud(compressed.base64, compressed.mimeType, undefined, lang);
      } else if (inputMode === 'image' && selectedImage) {
        result = await verifyPublicImageCloud(selectedImage.base64, selectedImage.mimeType, undefined, lang);
      } else {
        result = await verifyPublicClaimsCloud(inputText, lang);
      }
      setAnalysis(result);
      if (result?.claims) {
        result.claims.forEach((c) => {
          persistVerificationEvent(c.result.verdict, 'ONLY_IN_CLOUD', currentUid()).catch(() => {});
        });
      }
    } catch (err: any) {
      setCompressionProgress(null);
      setError(err.message || "Failed to analyze claim. Please check your internet connection.");
    } finally {
      setIsLoading(false);
    }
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
    <div className="space-y-8 max-w-4xl mx-auto">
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
                  setInputText(s.text);
                  setAnalysis(null);
                }}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-slate-50 transition-colors shadow-subtle"
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Input area */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card">
        {/* Input Mode Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-plum-100">
          <label className="text-sm font-semibold text-plum-950">
            {t.inputFormat}
          </label>
          <div className="flex items-center gap-1 bg-plum-50 p-1 rounded-xl border border-plum-200/80 text-xs font-medium">
            <button
              type="button"
              onClick={() => setInputMode('text')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'text' ? 'bg-plum-950 text-white shadow-sm font-semibold' : 'text-plum-700 hover:text-plum-950'
              }`}
            >
              <Type className="w-3.5 h-3.5" /> {t.textMode}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('image')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'image' ? 'bg-plum-950 text-white shadow-sm font-semibold' : 'text-plum-700 hover:text-plum-950'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" /> {t.imageMode}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('video')}
              style={inputMode === 'video' ? { backgroundColor: '#C026D3', color: '#FFFFFF' } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'video' ? 'shadow-sm font-semibold' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Video className="w-3.5 h-3.5" /> {lang === 'hi' ? 'वीडियो (.mp4)' : 'Video (.mp4)'}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('youtube')}
              style={inputMode === 'youtube' ? { backgroundColor: '#DC2626', color: '#FFFFFF' } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                inputMode === 'youtube' ? 'shadow-sm font-semibold' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Youtube className="w-3.5 h-3.5" /> {lang === 'hi' ? 'YouTube / Shorts' : 'YouTube / Shorts'}
            </button>
          </div>
        </div>

        {inputMode === 'text' ? (
          <textarea
            rows={5}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={t.textPlaceholder}
            className="w-full rounded-xl border border-plum-200 p-4 text-plum-950 focus:outline-none focus:ring-2 focus:ring-magenta-400/40 text-sm leading-relaxed font-normal bg-white shadow-subtle"
          />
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
              <div className="relative rounded-xl border border-plum-200 p-3 bg-plum-50/40 flex flex-col items-center gap-3">
                <img
                  src={selectedImage.previewUrl}
                  alt="Uploaded forwarded claim screenshot"
                  className="max-h-64 rounded-lg object-contain border border-plum-200 shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-magenta-600 font-semibold underline hover:text-magenta-700"
                >
                  {t.changeScreenshot}
                </button>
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
                <video
                  src={selectedVideo.previewUrl}
                  controls
                  className="max-h-64 w-full max-w-md rounded-lg border border-plum-200 bg-black shadow-sm"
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
              <label className="text-xs font-semibold text-slate-700 block">
                {lang === 'hi'
                  ? 'YouTube या YouTube Shorts लिंक पेस्ट करें (अधिकतम 1 मिनट):'
                  : 'Paste a public YouTube or Shorts link (1 minute max):'}
              </label>
              <input
                type="url"
                value={youtubeUrlInput}
                onChange={(e) => handleYouTubeInputChange(e.target.value)}
                placeholder="https://youtube.com/shorts/... or https://youtu.be/..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/30 text-sm bg-white shadow-subtle"
              />
            </div>

            {youtubeUrlInput.trim() && !parsedYouTube && (
              <p className="text-xs text-rose-700 font-medium">
                {lang === 'hi'
                  ? 'कृपया एक मान्य YouTube या YouTube Shorts URL दर्ज करें।'
                  : 'Please enter a valid YouTube or YouTube Shorts URL.'}
              </p>
            )}

            {parsedYouTube && (
              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-3">
                <div className="aspect-video w-full max-w-md mx-auto rounded-lg overflow-hidden border border-slate-200 bg-black">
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
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-400" /> {t.verifyButton}
              </>
            )}
          </button>
        </div>
      </div>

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
                {lang === 'hi' ? 'क्लाउड AI सत्यापन जारी है...' : 'Verifying Claims with Firebase Cloud AI...'}
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-xs font-mono font-bold">
              ONLY_IN_CLOUD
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
