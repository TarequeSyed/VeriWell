import React, { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, ShieldCheck, CheckCircle2, Volume2, VolumeX, Sparkles, RefreshCw, Cpu } from 'lucide-react';
import { evidenceCorpus } from '../services/evidence';
import { speakTextLocally, stopSpeakingLocally } from '../services/speech';
import { simplifyPublicEvidence } from '../services/ai/router';
import { translations, Language } from '../i18n/translations';

interface EvidenceStoriesProps {
  lang?: Language;
}

export const EvidenceStories: React.FC<EvidenceStoriesProps> = ({ lang = 'en' }) => {
  const t = translations[lang].stories;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [simplifiedText, setSimplifiedText] = useState<string | null>(null);
  const [isSimplifying, setIsSimplifying] = useState(false);

  const currentCard = evidenceCorpus[currentIndex];

  const resetCardState = () => {
    stopSpeakingLocally();
    setIsSpeaking(false);
    setSimplifiedText(null);
  };

  const handleNext = () => {
    resetCardState();
    setCurrentIndex((prev) => (prev + 1) % evidenceCorpus.length);
  };

  const handlePrev = () => {
    resetCardState();
    setCurrentIndex((prev) => (prev - 1 + evidenceCorpus.length) % evidenceCorpus.length);
  };

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeakingLocally();
      setIsSpeaking(false);
    } else if (currentCard) {
      const titleToRead = (lang === 'hi' && currentCard.title_hi) ? currentCard.title_hi : currentCard.title;
      const orgToRead = (lang === 'hi' && currentCard.organization_hi) ? currentCard.organization_hi : currentCard.organization;
      const textToRead = simplifiedText || ((lang === 'hi' && currentCard.paraphrase_hi) ? currentCard.paraphrase_hi : currentCard.paraphrase);
      
      const fullText = `${titleToRead}. ${orgToRead}: ${textToRead}`;
      speakTextLocally(
        fullText,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false),
        lang === 'hi' ? 'hi-IN' : 'en-US'
      );
    }
  };

  const handleSimplify = async () => {
    if (!currentCard || isSimplifying) return;
    setIsSimplifying(true);
    try {
      const textToSimplify = (lang === 'hi' && currentCard.paraphrase_hi) ? currentCard.paraphrase_hi : currentCard.paraphrase;
      const simplified = await simplifyPublicEvidence(textToSimplify, lang);
      setSimplifiedText(simplified);
    } catch (err) {
      console.error('Simplification error:', err);
    } finally {
      setIsSimplifying(false);
    }
  };

  const cardTitle = (lang === 'hi' && currentCard?.title_hi) ? currentCard.title_hi : currentCard?.title;
  const cardOrg = (lang === 'hi' && currentCard?.organization_hi) ? currentCard.organization_hi : currentCard?.organization;
  const cardParaphrase = (lang === 'hi' && currentCard?.paraphrase_hi) ? currentCard.paraphrase_hi : currentCard?.paraphrase;
  const cardScope = (lang === 'hi' && currentCard?.scope_hi) ? currentCard.scope_hi : currentCard?.scope;

  return (
    <div className="space-y-8 w-full max-w-6xl mx-auto">
      {/* Intro */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-forest-900 text-white rounded-xl border border-forest-950/20 shadow-sm mt-1">
            <BookOpen className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h2 className="heading-xl">{t.title}</h2>
            <p className="body-base mt-1">
              {t.desc}
            </p>
          </div>
        </div>
      </div>

      {/* Swipeable Story Card */}
      {currentCard && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 space-y-6 relative overflow-hidden shadow-card">
          {/* Progress indicators */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex gap-2 items-center">
              {evidenceCorpus.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    resetCardState();
                    setCurrentIndex(i);
                  }}
                  className={`h-1.5 rounded-full transition-all ${i === currentIndex ? 'w-10 bg-forest-900' : 'w-3 bg-slate-200'}`}
                />
              ))}
            </div>
            <span className="eyebrow text-slate-500">
              {t.cardOf} {currentIndex + 1} / {evidenceCorpus.length}
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                  {currentCard.topic}
                </span>
                <span className="text-xs text-slate-500 font-mono font-medium">
                  {t.auditedOn} {currentCard.checkedAt}
                </span>
              </div>

              {/* Action Buttons: TTS + Hybrid AI Simplification */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSimplify}
                  disabled={isSimplifying}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-slate-50 shadow-subtle transition-all"
                >
                  {isSimplifying ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> {t.simplifying}
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> {t.simplifyButton}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                    isSpeaking 
                      ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse' 
                      : 'border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-slate-50 shadow-subtle'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-rose-600" /> {t.stopButton}
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> {t.listenButton}
                    </>
                  )}
                </button>
              </div>
            </div>

            <h3 className="heading-lg">
              {cardTitle}
            </h3>

            <p className="body-lead font-normal text-slate-700 pt-1">
              {cardParaphrase}
            </p>

            {/* AI Simplified View */}
            {simplifiedText && (
              <div className="p-5 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2 mt-3 animate-fade-in shadow-subtle">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-700" /> {t.simplifiedTitle}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center gap-1 text-[10px] font-mono font-bold">
                    <Cpu className="w-3 h-3" /> PREFER_ON_DEVICE
                  </span>
                </div>
                <div className="body-base text-slate-800 whitespace-pre-line pt-1 font-normal">
                  {simplifiedText}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1 text-xs">
            <div className="font-bold text-slate-900 uppercase tracking-wider">{t.scopeLabel}</div>
            <div className="text-slate-600 font-normal">{cardScope}</div>
          </div>

          {/* Source footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t.sourceLabel} <strong className="text-slate-900">{cardOrg}</strong></span>
            </div>

            <a
              href={currentCard.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold hover:underline"
            >
              {t.officialGuidelines} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Navigation buttons */}
          <div className="flex justify-between items-center pt-3">
            <button
              type="button"
              onClick={handlePrev}
              className="btn-secondary p-3 rounded-full flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>
            <div className="text-xs font-semibold text-slate-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{t.verifiedStamp}</span>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="btn-pine p-3 rounded-full flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
