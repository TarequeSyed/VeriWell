import React, { useState, useEffect } from 'react';
import { 
  Lock, HeartHandshake, Sparkles, HelpCircle, CheckCircle2, 
  AlertCircle, RefreshCw, Send, Shield, Volume2, VolumeX,
  ShieldAlert, AlertTriangle, Stethoscope, Copy, Check, ShieldCheck
} from 'lucide-react';
import { exploreBeliefOnDevice, evaluateTeachBackOnDevice, evaluateDecisionFirewallOnDevice } from '../services/ai/router';
import { speakTextLocally, stopSpeakingLocally } from '../services/speech';
import { BeliefResult, TeachBackResult, DecisionFirewallAssessment } from '../types';
import { translations, Language } from '../i18n/translations';

interface BeliefEngineProps {
  initialClaimText?: string;
  initialEvidenceExcerpt?: string;
  lang?: Language;
}

export const BeliefEngine: React.FC<BeliefEngineProps> = ({
  initialClaimText,
  initialEvidenceExcerpt,
  lang = 'en'
}) => {
  const t = translations[lang].beliefEngine;

  const defaultClaim = lang === 'hi'
    ? "भिंडी का पानी 7 दिनों में शुगर जड़ से खत्म कर देता है और इंसुलिन छुड़वा देता है।"
    : "Natural okra water cures diabetes in 7 days and replaces prescription pills.";

  const defaultEvidence = lang === 'hi'
    ? "टाइप 2 डायबिटीज 7 दिनों में ठीक नहीं हो सकती। भिंडी पोषक हो सकती है लेकिन इंसुलिन या दवा रोकने से ब्लड शुगर खतरनाक स्तर पर बढ़ जाता है।"
    : "Type 2 diabetes cannot be cured in 7 days. While herbs provide minor dietary nutrients, abruptly stopping prescribed insulin or metformin causes dangerous glucose spikes and organ complications.";

  const defaultConcern = lang === 'hi'
    ? "मुझे रोज दवाइयां लेने से डर लगता है क्योंकि मेरे एक दोस्त ने कहा कि लंबे समय तक दवा खाने से किडनी हमेशा के लिए सड़ जाती है और डायलिसिस कराना पड़ता है।"
    : "I hate taking pills every day because my friend told me long-term medicines will permanently destroy my kidneys and make me end up on dialysis.";

  const [claimText, setClaimText] = useState(initialClaimText || defaultClaim);
  const [evidenceExcerpt, setEvidenceExcerpt] = useState(initialEvidenceExcerpt || defaultEvidence);
  const [userConcern, setUserConcern] = useState(defaultConcern);

  const [isAnalyzingConcern, setIsAnalyzingConcern] = useState(false);
  const [beliefResult, setBeliefResult] = useState<BeliefResult | null>(null);
  const [firewallResult, setFirewallResult] = useState<DecisionFirewallAssessment | null>(null);
  const [copiedCard, setCopiedCard] = useState(false);

  // Teach-back step
  const [teachBackAnswer, setTeachBackAnswer] = useState("");
  const [isEvaluatingTeachBack, setIsEvaluatingTeachBack] = useState(false);
  const [teachBackResult, setTeachBackResult] = useState<TeachBackResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      stopSpeakingLocally();
    };
  }, []);

  useEffect(() => {
    if (initialClaimText) setClaimText(initialClaimText);
    else setClaimText(defaultClaim);

    if (initialEvidenceExcerpt) setEvidenceExcerpt(initialEvidenceExcerpt);
    else setEvidenceExcerpt(defaultEvidence);

    setUserConcern(defaultConcern);
    setFirewallResult(null);
    setCopiedCard(false);
    stopSpeakingLocally();
    setIsSpeaking(false);
  }, [lang, initialClaimText, initialEvidenceExcerpt]);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeakingLocally();
      setIsSpeaking(false);
    } else if (beliefResult) {
      const fullText = `${beliefResult.reply}. ${lang === 'hi' ? 'चिंतन प्रश्न' : 'Reflection question'}: ${beliefResult.teachBackQuestion}`;
      speakTextLocally(
        fullText,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false),
        lang === 'hi' ? 'hi-IN' : 'en-US'
      );
    }
  };

  const handleAnalyzeConcern = async () => {
    if (!userConcern.trim()) return;
    setIsAnalyzingConcern(true);
    setError(null);
    setBeliefResult(null);
    setFirewallResult(null);
    setTeachBackResult(null);
    setCopiedCard(false);
    stopSpeakingLocally();
    setIsSpeaking(false);

    try {
      const [result, firewall] = await Promise.all([
        exploreBeliefOnDevice(userConcern, claimText, evidenceExcerpt, lang),
        evaluateDecisionFirewallOnDevice(userConcern, claimText, lang)
      ]);
      setBeliefResult(result);
      setFirewallResult(firewall);
    } catch (err: any) {
      setError(err.message || "On-device analysis error. Ensure Chrome on-device Gemini Nano is enabled.");
    } finally {
      setIsAnalyzingConcern(false);
    }
  };

  const handleCopyDiscussionCard = () => {
    if (!beliefResult) return;
    const questions = [
      teachBackResult?.nextQuestion || beliefResult.teachBackQuestion,
      ...(firewallResult?.clinicianQuestions || [])
    ].filter(Boolean);

    const cardText = lang === 'hi'
      ? `=== VeriWell डॉक्टर चर्चा कार्ड (Clinician Discussion Card) ===\nचिंता का विषय: ${beliefResult.underlyingConcern || userConcern}\n\nडॉक्टर से पूछने योग्य मुख्य प्रश्न:\n${questions.map((q, idx) => `${idx + 1}. ${q}`).join('\n')}\n\n(100% ऑन-डिवाइस प्राइवेसी सुरक्षा — VeriWell #BuildHybridAI)`
      : `=== VeriWell Clinician Discussion Card ===\nPatient Concern: ${beliefResult.underlyingConcern || userConcern}\n\nKey Questions to Ask Your Doctor:\n${questions.map((q, idx) => `${idx + 1}. ${q}`).join('\n')}\n\n(100% On-Device Privacy Guaranteed — VeriWell #BuildHybridAI)`;

    navigator.clipboard.writeText(cardText).then(() => {
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2500);
    });
  };

  const handleEvaluateTeachBack = async () => {
    if (!teachBackAnswer.trim() || !beliefResult) return;
    setIsEvaluatingTeachBack(true);

    try {
      const result = await evaluateTeachBackOnDevice(
        teachBackAnswer,
        evidenceExcerpt,
        beliefResult.teachBackQuestion,
        lang
      );
      setTeachBackResult(result);
    } catch (err: any) {
      setError(err.message || "Teach-back evaluation error.");
    } finally {
      setIsEvaluatingTeachBack(false);
    }
  };

  return (
    <div className="space-y-8 w-full max-w-6xl mx-auto">
      {/* On-device privacy banner - Refined Bio-Clinical Palette */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-forest-900 text-white rounded-xl border border-forest-950/20 shadow-sm mt-1 flex-shrink-0">
            <Lock className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="space-y-2 flex-grow">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                {t.bannerBadge}
              </span>
              <span className="eyebrow text-emerald-800 font-semibold">{t.bannerSub}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-mono font-medium ml-auto hidden sm:inline-block">
                0 KB Cloud Egress Guaranteed
              </span>
            </div>
            <h2 className="heading-xl text-forest-950">{t.bannerTitle}</h2>
            <p className="body-base text-slate-600">
              {t.bannerDesc}
            </p>
          </div>
        </div>
      </div>

      {/* Selected claim context */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card">
        <h3 className="eyebrow flex items-center gap-2 text-forest-900">
          <Shield className="w-4 h-4 text-emerald-600" /> {t.topicTitle}
        </h3>
        
        <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2 text-sm">
          <div>
            <span className="font-bold text-forest-950">{t.viralClaimLabel} </span>
            <span className="text-slate-800 font-medium italic">"{claimText}"</span>
          </div>
          <div className="pt-2 border-t border-slate-200/80">
            <span className="font-bold text-forest-950">{t.verifiedFactLabel} </span>
            <span className="text-slate-700 font-normal">{evidenceExcerpt}</span>
          </div>
        </div>

        {/* User concern input */}
        <div className="space-y-2 pt-2">
          <label className="block heading-sm text-forest-950">
            {t.inputLabel}
          </label>
          <p className="body-sm text-slate-500">
            {t.inputSubtitle}
          </p>
          <textarea
            rows={4}
            value={userConcern}
            onChange={(e) => setUserConcern(e.target.value)}
            placeholder={t.inputPlaceholder}
            className="w-full rounded-xl border border-slate-300 p-4 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 text-sm leading-relaxed font-normal bg-white shadow-subtle"
          />
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleAnalyzeConcern}
            disabled={isAnalyzingConcern || !userConcern.trim()}
            className="btn-pine inline-flex items-center gap-2 px-6 py-3 text-sm"
          >
            {isAnalyzingConcern ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> {t.reflecting}
              </>
            ) : (
              <>
                <HeartHandshake className="w-4 h-4 text-emerald-400" /> {t.reflectButton}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-sm font-medium flex items-center gap-3 shadow-subtle">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Decision Firewall Emergency Alert */}
      {firewallResult?.isEmergency && (
        <div className="p-6 bg-rose-600 text-white rounded-2xl border border-rose-700 shadow-lg space-y-3 animate-pulse">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-yellow-300 flex-shrink-0" />
            <h3 className="heading-lg text-white">
              {lang === 'hi' ? 'आपातकालीन चेतावनी (Acute Emergency Alert)' : 'Urgent Medical Emergency Notice'}
            </h3>
          </div>
          <p className="body-lead font-bold text-yellow-100">
            {firewallResult.safetyConcern}
          </p>
          <div className="p-3 bg-rose-950/60 rounded-lg border border-rose-400/50 font-mono text-sm text-rose-100">
            {firewallResult.distinctionNotice}
          </div>
          <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
            <span className="font-extrabold text-lg text-white underline">
              {firewallResult.recommendedAction}
            </span>
            <span className="px-4 py-2 bg-yellow-400 text-rose-950 font-black rounded-xl text-sm shadow-sm">
              Call 112 / 911 / 108
            </span>
          </div>
        </div>
      )}

      {/* Decision Firewall High-Risk Interception Card */}
      {firewallResult && !firewallResult.isEmergency && firewallResult.isHighRiskAction && (
        <div className="bg-gradient-to-br from-amber-50/70 via-rose-50/50 to-white border border-rose-200/90 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-rose-200/70 pb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-rose-600" />
              <span className="heading-md text-rose-950">
                {lang === 'hi' ? 'डिसिजन फायरवॉल (Decision Firewall)' : 'Decision Firewall'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-200 font-bold text-xs">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
              {lang === 'hi' ? 'उच्च-जोखिम निर्णय इंटरसेप्टेड' : 'HIGH-RISK ACTION INTERCEPTED'}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <span className="eyebrow text-rose-900">
                {lang === 'hi' ? 'पहचाना गया संभावित कदम:' : 'Identified Proposed Action:'}
              </span>
              <p className="font-bold text-forest-950 text-base mt-0.5">
                "{firewallResult.actionIdentified}"
              </p>
            </div>

            <div className="p-4 bg-white/90 rounded-xl border border-rose-200 space-y-2">
              <span className="eyebrow text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                {lang === 'hi' ? 'साक्ष्य-आधारित सुरक्षा चिंता (Evidence Safety Risk):' : 'Evidence-Based Safety Risk:'}
              </span>
              <p className="body-base text-slate-800 leading-relaxed font-medium">
                {firewallResult.safetyConcern}
              </p>
            </div>

            <p className="text-xs text-slate-600 italic border-l-4 border-rose-500 pl-3 py-0.5 font-medium">
              {firewallResult.distinctionNotice}
            </p>

            <div className="p-3 bg-lime-50 border border-lime-300 rounded-xl flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-plum-950 text-sm inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-lime-700 flex-shrink-0" />
                <span>{firewallResult.recommendedAction}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Belief Engine Reflection Results */}
      {beliefResult && (
        <div className="space-y-6">
          {/* Belief Mirror: Cognitive Deconstruction */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-card">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <span className="heading-md text-forest-950">
                  {lang === 'hi' ? 'बिलीफ मिरर: विचारों का साक्ष्य विश्लेषण' : 'Belief Mirror: Cognitive Deconstruction'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs">
                  {t.concernBadge} {beliefResult.concern.replace('_', ' ').toUpperCase()}
                </span>
              </div>
            </div>

            {/* Underlying Concern & Evidence Source */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
                <span className="eyebrow text-slate-500">
                  {lang === 'hi' ? 'मूल चिंता (Underlying Concern):' : 'Underlying Concern:'}
                </span>
                <p className="font-bold text-forest-950 mt-1">
                  {beliefResult.underlyingConcern || userConcern}
                </p>
              </div>
              <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
                <span className="eyebrow text-slate-500">
                  {lang === 'hi' ? 'विश्वास का स्रोत (Evidence Source):' : 'Belief Source:'}
                </span>
                <p className="font-bold text-forest-950 mt-1">
                  {beliefResult.evidenceSource || (lang === 'hi' ? 'अनौपचारिक व्यक्तिगत चर्चा' : 'Informal anecdote')}
                </p>
              </div>
            </div>

            {/* Facts vs Assumptions vs Anecdotes 3-Column Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950 uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {lang === 'hi' ? 'स्थापित तथ्य (Facts)' : 'Verified Facts'}
                </div>
                <ul className="text-xs text-slate-700 space-y-1 font-medium list-disc list-inside">
                  {(beliefResult.facts || [
                    lang === 'hi' ? 'डायबिटीज निरंतर नियंत्रण की मांग करती है।' : 'Chronic conditions require continuous management.'
                  ]).map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950 uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  {lang === 'hi' ? 'मान्यताएं (Assumptions)' : 'Assumptions'}
                </div>
                <ul className="text-xs text-slate-700 space-y-1 font-medium list-disc list-inside">
                  {(beliefResult.assumptions || [
                    lang === 'hi' ? 'मान लेना कि सभी दवाएं नुकसान करती हैं।' : 'Assuming all prescribed drugs damage organs.'
                  ]).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 bg-sky-50/60 rounded-xl border border-sky-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-950 uppercase tracking-wider">
                  <HelpCircle className="w-4 h-4 text-sky-600" />
                  {lang === 'hi' ? 'किस्से (Anecdotes)' : 'Anecdotes'}
                </div>
                <ul className="text-xs text-slate-700 space-y-1 font-medium list-disc list-inside">
                  {(beliefResult.anecdotes || [
                    lang === 'hi' ? 'मित्रों द्वारा सुने गए व्यक्तिगत किस्से।' : 'Unverified friend or social anecdotes.'
                  ]).map((an, i) => (
                    <li key={i}>{an}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Evidence Comparison & Gaps */}
            {beliefResult.evidenceComparison && (
              <div className="p-4 bg-teal-50/40 rounded-xl border border-teal-200 space-y-1.5">
                <span className="eyebrow text-teal-900">
                  {lang === 'hi' ? 'चिकित्सीय साक्ष्य तुलना (WHO / NIDDK Consensus):' : 'Clinical Evidence Comparison (WHO / NIDDK):'}
                </span>
                <p className="body-sm text-slate-700 font-normal leading-relaxed">
                  {beliefResult.evidenceComparison}
                </p>
              </div>
            )}

            {/* Empathetic Reflection */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-slate-500">
                  {t.reflectionTitle}
                </span>
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1.5 shadow-subtle transition-all"
                  title={lang === 'hi' ? 'सहानुभूतिपूर्ण सलाह सुनें' : 'Listen aloud to the empathetic advice'}
                >
                  {isSpeaking ? (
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
              <p className="body-lead font-medium text-slate-800 leading-relaxed bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                "{beliefResult.reply}"
              </p>
            </div>

            {/* Socratic Teach-Back Interaction */}
            <div className="p-5 bg-emerald-50/40 border border-emerald-200/90 rounded-2xl space-y-3 mt-4 shadow-subtle">
              <div className="flex items-center gap-2 text-forest-950 heading-sm">
                <HelpCircle className="w-5 h-5 text-emerald-700" />
                <span>{t.teachBackTitle}</span>
              </div>
              <p className="body-base italic font-normal leading-relaxed text-slate-700">
                "{beliefResult.teachBackQuestion}"
              </p>

              <div className="pt-2 space-y-3">
                <textarea
                  rows={3}
                  value={teachBackAnswer}
                  onChange={(e) => setTeachBackAnswer(e.target.value)}
                  placeholder={t.teachBackPlaceholder}
                  className="w-full rounded-xl border border-slate-300 p-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 text-sm font-normal bg-white shadow-subtle"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleEvaluateTeachBack}
                    disabled={isEvaluatingTeachBack || !teachBackAnswer.trim()}
                    className="btn-pine inline-flex items-center gap-2 px-5 py-2.5 text-xs"
                  >
                    {isEvaluatingTeachBack ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> {t.evaluating}
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 text-emerald-300" /> {t.submitTeachBack}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Teach-Back Evaluation Feedback */}
          {teachBackResult && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                {teachBackResult.comprehension === 'understood' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-amber-600" />
                )}
                <h4 className="heading-md">
                  {t.feedbackTitle} ({teachBackResult.comprehension.toUpperCase()})
                </h4>
              </div>

              <p className="body-base text-slate-700">
                {teachBackResult.explanation}
              </p>

              {teachBackResult.nextQuestion && (
                <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1 shadow-subtle">
                  <span className="eyebrow text-slate-500">{t.doctorQuestionLabel}</span>
                  <p className="body-lead font-bold text-forest-950">
                    "{teachBackResult.nextQuestion}"
                  </p>
                </div>
              )}

              {/* 3-Point Clinician Discussion Card (Step 4 of unified journey) */}
              <div className="p-5 bg-gradient-to-br from-emerald-50/70 to-white rounded-2xl border border-emerald-200 space-y-3 shadow-card">
                <div className="flex items-center justify-between gap-2 border-b border-emerald-100 pb-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-emerald-700" />
                    <span className="heading-sm text-forest-950">
                      {lang === 'hi' ? '3-बिंदु डॉक्टर चर्चा कार्ड (Clinician Discussion Card)' : '3-Point Clinician Discussion Card'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyDiscussionCard}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1.5 shadow-subtle transition-all"
                  >
                    {copiedCard ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{lang === 'hi' ? 'कॉपी हो गया!' : 'Card Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>{lang === 'hi' ? 'कार्ड कॉपी करें' : 'Copy Doctor Card'}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-600 font-normal">
                  {lang === 'hi'
                    ? 'अपनी अगली क्लिनिक यात्रा में अपने डॉक्टर से यह प्रश्न पूछें ताकि आप बिना हिचकिचाहट अपने स्वास्थ्य का निर्णय ले सकें:'
                    : 'Bring these targeted questions to your next clinical appointment to verify medication safety directly with your care team:'}
                </p>

                <div className="space-y-2 pt-1">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 flex items-start gap-2 shadow-subtle">
                    <span className="text-emerald-700 font-bold">1.</span>
                    <span>{teachBackResult.nextQuestion || beliefResult.teachBackQuestion}</span>
                  </div>
                  {firewallResult?.clinicianQuestions?.[0] && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 flex items-start gap-2 shadow-subtle">
                      <span className="text-emerald-700 font-bold">2.</span>
                      <span>{firewallResult.clinicianQuestions[0]}</span>
                    </div>
                  )}
                  {firewallResult?.clinicianQuestions?.[1] && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 flex items-start gap-2 shadow-subtle">
                      <span className="text-emerald-700 font-bold">3.</span>
                      <span>{firewallResult.clinicianQuestions[1]}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
