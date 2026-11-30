import React, { useState } from 'react';
import {
  Sparkles,
  Shield,
  Lock,
  Cpu,
  Cloud,
  ArrowRight,
  CheckCircle2,
  Users,
  Activity,
  BookOpen,
  Zap,
  FileCheck2,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { Component as BgGradient } from '@/components/ui/bg-gredient';

interface LandingPageProps {
  lang: Language;
  onGetStarted: () => void;
  onJudgeDirectLaunch: () => void;
  onExploreStories?: () => void;
  onLaunchFeature: (tab: 'claim-lab' | 'belief-engine' | 'family-bridge' | 'stories' | 'monitor') => void;
  isLoggedIn?: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  onGetStarted,
  onJudgeDirectLaunch,
  onLaunchFeature,
  isLoggedIn = false,
}) => {
  const isHindi = lang === 'hi';
  const [quickClaim, setQuickClaim] = useState<string>(
    isHindi
      ? 'भिंडी का पानी 7 दिनों में शुगर जड़ से खत्म कर देता है'
      : 'Okra water cures Type 2 diabetes in 7 days'
  );
  const [quickConcern, setQuickConcern] = useState<string>(
    isHindi
      ? 'दवाइयों से किडनी खराब होने का डर (0KB ऑन-डिवाइस)'
      : 'Fear of long-term pill side effects (0KB On-Device)'
  );

  const pillars = [
    {
      id: 'claim-lab' as const,
      icon: Shield,
      title: isHindi ? 'पब्लिक क्लेम लैब' : 'Public Claim Lab',
      role: isHindi ? 'Gemini 3.5 Flash-Lite · क्लाउड OCR और WHO मिलान' : 'Cloud Vision OCR & WHO Guideline Grounding',
      frameBorder: 'border-mint-500',
      boxBg: 'bg-mint-50 text-plum-950',
    },
    {
      id: 'belief-engine' as const,
      icon: Lock,
      title: isHindi ? 'प्राइवेट बिलीफ इंजन' : 'Private Belief Engine',
      role: isHindi ? 'Gemini Nano · 0KB नेटवर्क लीकेज सहानुभूति संवाद' : '0KB Egress On-Device Gemini Nano Sanctum',
      frameBorder: 'border-lime-400',
      boxBg: 'bg-lime-50 text-plum-950',
    },
    {
      id: 'family-bridge' as const,
      icon: Users,
      title: isHindi ? 'फैमिली ब्रिज' : 'Family Bridge',
      role: isHindi ? 'शिष्ट पारिवारिक व्हाट्सएप संदेश व डॉक्टर चेकलिस्ट' : 'Respectful WhatsApp Counter-Forwards & Doctor Prep',
      frameBorder: 'border-magenta-400',
      boxBg: 'bg-magenta-50 text-magenta-700',
    },
    {
      id: 'monitor' as const,
      icon: Activity,
      title: isHindi ? 'हाइब्रिड टेलीमेट्री' : 'Hybrid Telemetry',
      role: isHindi ? 'वास्तविक समय लेटेंसी और 1-क्लिक ऑफलाइन सिम्युलेटर' : 'Real-Time Latency & 1-Click Offline Resilience',
      frameBorder: 'border-plum-400',
      boxBg: 'bg-plum-100 text-plum-900',
    },
  ];

  return (
    <div className="relative isolate pb-10 overflow-hidden">
      <BgGradient
        gradientFrom="#ffffff"
        gradientTo="#f3e8ff"
        gradientSize="140% 120%"
        gradientPosition="50% 5%"
        gradientStop="22%"
      />

      {/* ─── Quantexa-Inspired Split Hero with Flowing Wave Mesh ─── */}
      <section className="relative pt-6 pb-8 sm:pt-10 sm:pb-10">

        {/* Delicate Diagonal Flowing SVG Wave Mesh */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-75 -z-10"
          viewBox="0 0 1440 720"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="heroWaveGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#84CC16" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#D946EF" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#6E508F" stopOpacity="0.10" />
            </linearGradient>
          </defs>
          {Array.from({ length: 14 }).map((_, i) => {
            const offset = i * 26;
            return (
              <path
                key={i}
                d={`M -120 ${640 - offset * 0.6} C 320 ${540 - offset * 0.4}, 720 ${260 + offset * 0.5}, 1560 ${40 + offset * 0.7}`}
                stroke="url(#heroWaveGrad)"
                strokeWidth="1.25"
                fill="none"
              />
            );
          })}
        </svg>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* ─── Left Column: Editorial Headline + Pastel Info Box ─── */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] text-plum-900 text-xs font-medium">
                  #BuildHybridAI 2026
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-100 text-plum-950 text-xs font-semibold border border-lime-300/70">
                  <span className="w-1.5 h-1.5 rounded-full bg-lime-600 animate-pulse" />
                  Gemini Nano On-Device
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-magenta-100 text-magenta-700 text-xs font-semibold">
                  Firebase AI Logic
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="heading-display">
                  {isHindi ? (
                    <>
                      स्वास्थ्य सत्य,<br />
                      गोपनीयता के साथ
                    </>
                  ) : (
                    <>
                      Health Truth,<br />
                      Engineered for Privacy
                    </>
                  )}
                </h1>

                <p className="body-lead max-w-xl">
                  {isHindi
                    ? 'ऑन-डिवाइस Gemini Nano और Firebase AI Logic के संगम द्वारा वायरल स्वास्थ्य दावों की सटीक पड़ताल।'
                    : 'By leveraging hybrid on-device Gemini Nano and Firebase AI Logic contextual intelligence.'}
                </p>
              </div>

              {/* Pastel Mint-Lime Highlight Card */}
              <div className="inline-block bg-mint-50 border border-mint-500/20 rounded-xl px-5 py-3.5 space-y-1">
                <div className="text-sm font-bold text-plum-950">
                  {isHindi ? 'ड्यूल-डोमेन प्राइवेसी आर्किटेक्चर' : 'Dual-Domain Hybrid Architecture'}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-plum-800 font-medium">
                  <span>0 KB Private Egress</span>
                  <span className="text-magenta-500">•</span>
                  <span>&lt; 350ms Nano</span>
                  <span className="text-magenta-500">•</span>
                  <span>100% WHO Grounded</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-0.5">
                <button
                  type="button"
                  onClick={() => onLaunchFeature('stories')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-magenta-600 hover:text-magenta-700 transition-colors"
                >
                  <span>{isHindi ? 'WHO प्रमाणित तथ्य देखें' : 'Explore WHO Clinical Evidence'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* ─── Right Column: Floating White Card ─── */}
            <div className="lg:col-span-6">
              <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 sm:p-8 shadow-floating border border-plum-100 space-y-4">
                <h2 className="text-xl sm:text-2xl font-medium text-plum-950 tracking-tight">
                  {isHindi ? 'लाइव डेमो व दावा जांच शुरू करें' : 'Launch Live Workspace'}
                </h2>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-sans tracking-wider uppercase tracking-wider text-plum-500 mb-1">
                        {isHindi ? 'क्लाउड डोमेन' : 'Cloud Domain'}
                      </label>
                      <div className="w-full px-3 py-2 rounded-lg border border-plum-200/80 text-xs text-plum-800 bg-plum-50/40 font-medium truncate">
                        ONLY_IN_CLOUD · Flash-Lite
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-sans tracking-wider uppercase tracking-wider text-plum-500 mb-1">
                        {isHindi ? 'ऑन-डिवाइस डोमेन' : 'On-Device Sanctum'}
                      </label>
                      <div className="w-full px-3 py-2 rounded-lg border border-lime-300/80 text-xs text-plum-950 bg-lime-50/70 font-semibold truncate">
                        ONLY_ON_DEVICE · Nano
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-sans tracking-wider uppercase tracking-wider text-plum-500 mb-1">
                      {isHindi ? 'उदाहरण वायरल दावा (सार्वजनिक)' : 'Sample Viral Claim to Verify'}
                    </label>
                    <input
                      type="text"
                      value={quickClaim}
                      onChange={(e) => setQuickClaim(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-plum-200 text-xs sm:text-sm text-plum-900 focus:outline-none focus:ring-2 focus:ring-magenta-400/40 focus:border-magenta-400 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-sans tracking-wider uppercase tracking-wider text-plum-500 mb-1">
                      {isHindi ? 'निजी चिंता (केवल आपके डिवाइस पर)' : 'Private Patient Concern (Stays On-Device)'}
                    </label>
                    <input
                      type="text"
                      value={quickConcern}
                      onChange={(e) => setQuickConcern(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-plum-200 text-xs sm:text-sm text-plum-900 focus:outline-none focus:ring-2 focus:ring-lime-400/60 focus:border-lime-500 transition-all"
                    />
                  </div>

                  <p className="text-[11px] text-plum-600 leading-relaxed">
                    {isHindi
                      ? 'व्यक्तिगत विचार 100% आपके डिवाइस (Gemini Nano) पर रहते हैं। शून्य सर्वर ट्रैकिंग।'
                      : 'By launching, personal thoughts stay 100% on-device via Gemini Nano. Zero server egress.'}
                  </p>
                </div>

                <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onJudgeDirectLaunch}
                    className="btn-mint w-full sm:w-auto px-7 py-2.5 text-sm gap-2 font-semibold"
                    title="Instant 1-Click Demo for Hackathon Judges"
                  >
                    <Zap className="w-4 h-4 text-plum-950 fill-plum-950" />
                    <span>{isHindi ? '1-क्लिक जज डेमो' : '1-Click Judge Demo'}</span>
                  </button>

                  {isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => onLaunchFeature('claim-lab')}
                      className="btn-magenta w-full sm:w-auto px-6 py-2.5 text-sm gap-2"
                    >
                      <span>{isHindi ? 'वर्कस्पेस खोलें' : 'Open Console'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGetStarted}
                      className="btn-magenta w-full sm:w-auto px-6 py-2.5 text-sm gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isHindi ? 'शुरू करें' : 'Get Started'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ─── Bottom Trust Strip ─── */}
          <div className="mt-10 pt-6 border-t border-plum-100/80">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-plum-600 mb-3">
              {isHindi ? 'प्रमाणित आधार व तकनीक' : 'GROUNDED IN & POWERED BY'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-center text-plum-900">
              <div className="flex items-center gap-2 font-semibold text-sm sm:text-base tracking-tight">
                <span className="w-2.5 h-2.5 rounded-full bg-lime-400" />
                <span>WHO Guidelines</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-sm sm:text-base tracking-tight">
                <span className="w-2.5 h-2.5 rounded-full bg-magenta-500" />
                <span>NIDDK Corpus</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-sm sm:text-base tracking-tight">
                <span className="w-2.5 h-2.5 rounded-full bg-mint-500" />
                <span>Firebase AI Logic</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-sm sm:text-base tracking-tight">
                <span className="w-2.5 h-2.5 rounded-full bg-plum-800" />
                <span>Gemini Nano</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Reference-Matched 4-Column Pillars + Deep Plum Gradient Split ─── */}
      <section className="relative py-8 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Left-Aligned Section Title (Matching "Speakers" in Reference) */}
          <div>
            <h2 className="heading-xl text-plum-950">
              {isHindi ? 'मुख्य बुद्धिमत्ता स्तंभ' : 'Intelligence Pillars'}
            </h2>
          </div>

          {/* 4-Column Row with Signature Offset Geometric Icon Frames */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.id} className="space-y-3 group">
                  {/* Offset Colored Geometric Frame Icon Box */}
                  <div className="relative w-16 h-16 mb-4">
                    <div
                      className={`w-14 h-14 rounded-xl ${pillar.boxBg} flex items-center justify-center shadow-subtle`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div
                      className={`absolute top-1.5 left-1.5 w-14 h-14 rounded-xl border-2 ${pillar.frameBorder} pointer-events-none transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5`}
                    />
                  </div>

                  <h3 className="text-base font-bold text-plum-950 tracking-tight">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-plum-700 leading-relaxed">
                    {pillar.role}
                  </p>
                  <button
                    type="button"
                    onClick={() => onLaunchFeature(pillar.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-plum-700 hover:text-magenta-600 transition-colors pt-1"
                  >
                    <span>{isHindi ? 'और जानें' : 'LEARN MORE'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* 2-Column Split: Deep Plum-to-Magenta Gradient Card + 3-Bullet Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2">
            {/* Left Deep Plum-to-Magenta Card */}
            <div className="lg:col-span-6 rounded-2xl p-7 sm:p-9 bg-gradient-to-br from-[#2E0E4E] via-[#591C75] to-[#982680] text-white shadow-floating space-y-4">
              <h3 className="text-xl sm:text-2xl font-medium text-white leading-snug">
                {isHindi
                  ? 'व्यक्तिगत स्वास्थ्य भय को उजागर किए बिना वायरल दावों का सच जानें'
                  : 'Unraveling viral health misinformation by pairing clinical truth with on-device privacy'}
              </h3>
              <p className="text-xs sm:text-sm text-plum-100/90 leading-relaxed font-normal">
                {isHindi
                  ? 'गलत स्वास्थ्य फॉरवर्ड अक्सर लोगों को इंसुलिन या बीपी की दवाएं अचानक बंद करने के लिए प्रेरित करते हैं। VeriWell सार्वजनिक दावों को क्लाउड में WHO और NIDDK दिशानिर्देशों से मिलाता है, जबकि आपकी निजी चिंताओं को Gemini Nano के माध्यम से पूरी तरह आपके डिवाइस पर सुरक्षित रखता है।'
                  : 'Misleading health forwards often push patients to abruptly stop life-saving insulin or blood pressure prescriptions. VeriWell cross-references public claims against official WHO and NIDDK guidelines in the cloud, while parsing intimate patient hesitations locally on-device via Gemini Nano.'}
              </p>
              <div className="pt-1 text-xs font-sans tracking-wider text-lime-300">
                who.int · niddk.nih.gov · Firebase AI Logic
              </div>
            </div>

            {/* Right 3-Bullet Checklist */}
            <div className="lg:col-span-6 space-y-5 lg:pl-4">
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-magenta-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-plum-800 leading-relaxed">
                  {isHindi
                    ? 'सार्वजनिक दावा सत्यापन (ONLY_IN_CLOUD) को निजी मरीज संवाद (ONLY_ON_DEVICE) से अलग रखने से क्लाउड डेटा लीकेज शून्य हो जाता है।'
                    : 'Partitioning public claim verification (ONLY_IN_CLOUD) from intimate patient fears (ONLY_ON_DEVICE) guarantees zero cloud leakage of personal health worries.'}
                </p>
              </div>
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-lime-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-plum-800 leading-relaxed">
                  {isHindi
                    ? 'आपातकालीन लक्षण (सीने में दर्द, स्ट्रोक संकेत) और दवा रोकने के जोखिम तुरंत डिसीजन फायरवॉल द्वारा रोके जाते हैं।'
                    : 'Deterministic Decision Firewall intercepts acute emergency symptoms (112/911) and abrupt treatment cessation before AI generation.'}
                </p>
              </div>
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-plum-700 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-plum-800 leading-relaxed">
                  {isHindi
                    ? 'बिलीफ मिरर, सुकराती टीक-बैक और फैमिली ब्रिज मिलकर परिवार के लिए शिष्ट व्हाट्सएप संदेश व 3-बिंदु डॉक्टर चर्चा कार्ड बनाते हैं।'
                    : 'Belief Mirror, Socratic Teach-Back, and Family Bridge turn audited facts into respectful WhatsApp counter-forwards and a 3-point doctor visit card.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Asymmetric Bento Card Grid (5 VeriWell Modules + Dual-Domain) ─── */}
      <section id="features" className="relative py-8 sm:py-10 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Left-Aligned Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-lime-100 text-plum-950 text-xs font-semibold">
                {isHindi ? 'VeriWell सूट' : 'VeriWell Suite'}
              </span>
              <h2 className="heading-xl">
                {isHindi ? 'हाइब्रिड वर्कस्पेस के 5 मुख्य मॉड्यूल' : 'Five Purpose-Built Health Modules'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-plum-600 max-w-md">
              {isHindi
                ? 'प्रत्येक मॉड्यूल को विशेष रूप से क्लाउड सटीकता या ऑन-डिवाइस गोपनीयता के लिए बनाया गया है।'
                : 'Each capability is purpose-built for either cloud clinical scale or zero-egress on-device privacy.'}
            </p>
          </div>

          {/* 12-Column Asymmetric Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Bento Card 1 (Large Span-7): Public Claim Lab */}
            <div className="md:col-span-7 bg-white border border-plum-100 rounded-2xl p-6 sm:p-7 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between relative overflow-hidden group">
              <div className="h-1 bg-gradient-to-r from-magenta-500 to-plum-700 absolute top-0 left-0 right-0" />
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-magenta-100 text-magenta-700 text-[10px] font-sans tracking-wider font-bold">
                    ONLY_IN_CLOUD
                  </span>
                  <Cloud className="w-4 h-4 text-magenta-600" />
                </div>
                <h3 className="heading-md">
                  {isHindi ? '01 / पब्लिक क्लेम लैब — मल्टीमोडल OCR' : '01 / Public Claim Lab — Multimodal OCR & Fact Check'}
                </h3>
                <p className="body-sm">
                  {isHindi
                    ? 'व्हाट्सएप स्क्रीनशॉट या वायरल टेक्स्ट ड्रॉप करें। Gemini 3.5 Flash-Lite द्वारा WHO और NIDDK के मेडिकल दस्तावेजों से सेकंडों में मिलान।'
                    : 'Drop viral WhatsApp screenshots or text forwards. Firebase AI Logic extracts structured claims and cross-references official WHO and NIDDK guidelines with citation guards.'}
                </p>
              </div>
              <div className="pt-5 flex items-center justify-between border-t border-plum-100 mt-5">
                <span className="text-[11px] font-sans tracking-wider text-plum-500">Gemini 3.5 Flash-Lite · SSL + App Check</span>
                <button
                  type="button"
                  onClick={() => onLaunchFeature('claim-lab')}
                  className="btn-magenta px-4 py-1.5 text-xs gap-1.5"
                >
                  <span>{isHindi ? 'खोलें' : 'Launch'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Bento Card 2 (Span-5): Private Belief Engine */}
            <div className="md:col-span-5 bg-white border border-lime-300/60 rounded-2xl p-6 sm:p-7 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between relative overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-lime-400 to-mint-500 absolute top-0 left-0 right-0" />
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-lime-400 text-plum-950 text-[10px] font-sans tracking-wider font-bold">
                    ONLY_ON_DEVICE · 0KB
                  </span>
                  <Lock className="w-4 h-4 text-lime-700" />
                </div>
                <h3 className="heading-md">
                  {isHindi ? '02 / द बिलीफ इंजन — ऑन-डिवाइस सैंक्टम' : '02 / Private Belief Engine & Mirror'}
                </h3>
                <p className="body-sm">
                  {isHindi
                    ? 'दवाइयों के डर और साइड-इफेक्ट्स की शंकाएं Gemini Nano पर 100% स्थानीय रूप से हल होती हैं। शून्य नेटवर्क ट्रांसमिशन।'
                    : 'Patient hesitations are parsed locally by Chrome Gemini Nano. Deconstructs facts vs assumptions, runs the Decision Firewall, and guides Socratic teach-back.'}
                </p>
              </div>
              <div className="pt-5 flex items-center justify-between border-t border-plum-100 mt-5">
                <span className="text-[11px] font-sans tracking-wider text-lime-700 font-semibold">100% Offline-Capable</span>
                <button
                  type="button"
                  onClick={() => onLaunchFeature('belief-engine')}
                  className="btn-mint px-4 py-1.5 text-xs gap-1.5"
                >
                  <span>{isHindi ? 'खोलें' : 'Launch'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Bento Card 3 (Span-4): Family Bridge */}
            <div className="md:col-span-4 bg-white border border-plum-100 rounded-2xl p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-plum-100 text-plum-800 text-[10px] font-sans tracking-wider font-bold">
                    HYBRID BRIDGE
                  </span>
                  <Users className="w-4 h-4 text-plum-700" />
                </div>
                <h3 className="heading-sm">
                  {isHindi ? '03 / फैमिली ब्रिज व डॉक्टर कार्ड' : '03 / Family Bridge & Doctor Prep'}
                </h3>
                <p className="text-xs text-plum-600 leading-relaxed">
                  {isHindi
                    ? 'परिवार के व्हाट्सएप ग्रुप के लिए सम्मानजनक संदेश और डॉक्टर से पूछने के लिए कस्टम प्रश्न सूची।'
                    : 'Culturally respectful WhatsApp counter-forwards in 3 tones plus custom doctor consultation questions.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchFeature('family-bridge')}
                className="text-xs font-semibold text-magenta-600 hover:text-magenta-700 inline-flex items-center gap-1"
              >
                <span>{isHindi ? 'मॉड्यूल खोलें' : 'Open Family Bridge'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bento Card 4 (Span-4): Audited Stories & TTS */}
            <div className="md:col-span-4 bg-white border border-plum-100 rounded-2xl p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-mint-50 text-plum-950 border border-mint-500/30 text-[10px] font-sans tracking-wider font-bold">
                    PREFER_ON_DEVICE
                  </span>
                  <BookOpen className="w-4 h-4 text-lime-700" />
                </div>
                <h3 className="heading-sm">
                  {isHindi ? '04 / प्रमाणित कहानियां व लोकल TTS' : '04 / Audited Stories & Local TTS'}
                </h3>
                <p className="text-xs text-plum-600 leading-relaxed">
                  {isHindi
                    ? 'सरल भाषा में WHO तथ्य और शून्य क्लाउड शुल्क के साथ हिंदी-अंग्रेजी ब्राउज़र ऑडियो वर्णन।'
                    : 'Plain-language WHO/NIDDK clinical facts with bilingual EN/HI on-device browser speech synthesis.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchFeature('stories')}
                className="text-xs font-semibold text-lime-700 hover:text-plum-950 inline-flex items-center gap-1"
              >
                <span>{isHindi ? 'तथ्य पढ़ें' : 'Browse Stories'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bento Card 5 (Span-4): Hybrid Telemetry */}
            <div className="md:col-span-4 bg-white border border-plum-100 rounded-2xl p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-lime-100 text-plum-950 text-[10px] font-sans tracking-wider font-bold">
                    OBSERVABILITY
                  </span>
                  <Activity className="w-4 h-4 text-magenta-600" />
                </div>
                <h3 className="heading-sm">
                  {isHindi ? '05 / लाइव हाइब्रिड टेलीमेट्री' : '05 / Live Telemetry & Offline Sim'}
                </h3>
                <p className="text-xs text-plum-600 leading-relaxed">
                  {isHindi
                    ? 'मिलीसेकंड लेटेंसी, हार्डवेयर रूटिंग स्रोत और वाई-फाई बंद किए बिना 1-क्लिक ऑफलाइन टेस्ट।'
                    : 'Inspect real-time ms latency, hardware execution source, and simulate full offline outages in 1 click.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchFeature('monitor')}
                className="text-xs font-semibold text-magenta-600 hover:text-magenta-700 inline-flex items-center gap-1"
              >
                <span>{isHindi ? 'टेलीमेट्री देखें' : 'Inspect Telemetry'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Compact Clinical Grounding & Specs Bento Row ─── */}
      <section id="clinical-evidence" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-magenta-100 text-magenta-700 text-xs font-semibold">
              {isHindi ? 'प्रमाणित क्लिनिकल आधार' : 'Clinical Ground Truth'}
            </span>
            <h2 className="heading-xl mt-1.5">
              {isHindi ? 'WHO और NIDDK ऑडिटेड साक्ष्य' : 'Peer-Audited Clinical Evidence'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-plum-100 rounded-2xl p-5 space-y-2.5 shadow-subtle hover:shadow-card transition-all">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-lime-100 text-plum-950 text-[10px] font-sans tracking-wider font-bold">
                WHO GUIDELINE
              </span>
              <span className="text-[10px] font-sans tracking-wider text-plum-500">Type 2 Diabetes</span>
            </div>
            <h4 className="heading-sm">
              {isHindi ? 'करेला व मेथी बनाम इंसुलिन' : 'Bitter Melon & Herbs vs Insulin'}
            </h4>
            <p className="text-xs text-plum-600 leading-relaxed">
              {isHindi
                ? 'WHO पुष्टि करता है कि कोई भी घरेलू पौधा इंसुलिन या मेटफॉर्मिन का विकल्प नहीं है। दवा बंद करने से कीटोएसिडोसिस का खतरा रहता है।'
                : 'WHO guidelines confirm no botanical remedy replaces insulin or metformin. Abrupt cessation risks diabetic ketoacidosis.'}
            </p>
            <div className="pt-2 border-t border-plum-100 flex items-center justify-between text-[11px] font-semibold text-lime-700">
              <span>{isHindi ? 'सत्यापित साक्ष्य' : 'Verified Clinical Source'}</span>
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white border border-plum-100 rounded-2xl p-5 space-y-2.5 shadow-subtle hover:shadow-card transition-all">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-magenta-100 text-magenta-700 text-[10px] font-sans tracking-wider font-bold">
                NIDDK STATEMENT
              </span>
              <span className="text-[10px] font-sans tracking-wider text-plum-500">Renal & BP</span>
            </div>
            <h4 className="heading-sm">
              {isHindi ? 'बीपी दवा और किडनी सुरक्षा' : 'Blood Pressure & Kidney Preservation'}
            </h4>
            <p className="text-xs text-plum-600 leading-relaxed">
              {isHindi
                ? 'उच्च रक्तचाप की दवाएं किडनी को क्षति से बचाती हैं। अनियंत्रित काढ़े पोटेशियम बढ़ाकर किडनी को नुकसान पहुंचा सकते हैं।'
                : 'Antihypertensives actively shield nephrons. Unregulated detox potions can introduce potassium overload, damaging kidney function.'}
            </p>
            <div className="pt-2 border-t border-plum-100 flex items-center justify-between text-[11px] font-semibold text-magenta-600">
              <span>{isHindi ? 'सत्यापित साक्ष्य' : 'Verified Clinical Source'}</span>
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white border border-plum-100 rounded-2xl p-5 space-y-2.5 shadow-subtle hover:shadow-card transition-all">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-plum-100 text-plum-900 text-[10px] font-sans tracking-wider font-bold">
                CLINICAL TRIAGE
              </span>
              <span className="text-[10px] font-sans tracking-wider text-plum-500">Cardiovascular</span>
            </div>
            <h4 className="heading-sm">
              {isHindi ? 'स्ट्रोक व आपात चेतावनी' : 'Stroke & Emergency Triage'}
            </h4>
            <p className="text-xs text-plum-600 leading-relaxed">
              {isHindi
                ? 'अचानक चक्कर आना, एक तरफ सुन्नपन या सीने में तेज दर्द तत्काल 112 / 911 आपातकालीन चेतावनी सक्रिय करता है।'
                : 'Sudden weakness, facial drooping, or severe chest discomfort bypass all AI verification and trigger an immediate emergency hospital alert.'}
            </p>
            <div className="pt-2 border-t border-plum-100 flex items-center justify-between text-[11px] font-semibold text-plum-800">
              <span>{isHindi ? 'तत्काल चेतावनी' : 'Emergency Triage Guard'}</span>
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
        </div>
      </section>

      {/* ─── Compact Specs & Dual-Domain Strip ─── */}
      <section id="specs" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 scroll-mt-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-plum-50/70 border border-plum-100 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-sans tracking-wider font-bold text-lime-700 uppercase">
              <Cpu className="w-3.5 h-3.5" /> On-Device AI
            </div>
            <div className="text-sm font-semibold text-plum-950">Gemini Nano (0KB Egress)</div>
            <p className="text-[11px] text-plum-600">ONLY_ON_DEVICE mode via Firebase AI Logic.</p>
          </div>
          <div className="bg-plum-50/70 border border-plum-100 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-sans tracking-wider font-bold text-magenta-700 uppercase">
              <Cloud className="w-3.5 h-3.5" /> Cloud AI
            </div>
            <div className="text-sm font-semibold text-plum-950">Gemini 3.5 Flash-Lite</div>
            <p className="text-[11px] text-plum-600">Multimodal OCR & WHO corpus grounding.</p>
          </div>
          <div className="bg-plum-50/70 border border-plum-100 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-sans tracking-wider font-bold text-plum-700 uppercase">
              <Activity className="w-3.5 h-3.5" /> Observability
            </div>
            <div className="text-sm font-semibold text-plum-950">Firestore Tracing</div>
            <p className="text-[11px] text-plum-600">Exact ms latency & hardware source telemetry.</p>
          </div>
          <div className="bg-plum-50/70 border border-plum-100 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-sans tracking-wider font-bold text-lime-700 uppercase">
              <Lock className="w-3.5 h-3.5" /> Air-Gapped
            </div>
            <div className="text-sm font-semibold text-plum-950">1-Click Offline Sim</div>
            <p className="text-[11px] text-plum-600">100% resilient even with zero Wi-Fi.</p>
          </div>
        </div>
      </section>

      {/* ─── Pre-Footer CTA Container: Deep Midnight Plum + Lime Green + Magenta ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <section className="rounded-3xl p-8 sm:p-10 bg-plum-950 text-white shadow-floating relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-magenta-600/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-lime-400/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-xl space-y-2 text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-magenta-500/20 text-magenta-200 border border-magenta-400/30 text-xs font-semibold">
              {isHindi ? 'तुरंत शुरू करें' : 'Live Interactive Demo'}
            </span>
            <h2 className="heading-lg text-white">
              {isHindi
                ? 'हाइब्रिड स्वास्थ्य AI का भविष्य लाइव परखें'
                : 'Experience Privacy-First Health Intelligence.'}
            </h2>
            <p className="text-xs sm:text-sm text-plum-200">
              {isHindi
                ? 'जजों और मूल्यांकनकर्ताओं के लिए कोई साइनअप आवश्यक नहीं। 1-क्लिक एक्सेस से तुरंत जांच करें।'
                : 'Built for #BuildHybridAI 2026. Zero registration needed for evaluators.'}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onJudgeDirectLaunch}
              className="btn-mint px-6 py-3 text-sm inline-flex items-center gap-2 font-semibold"
            >
              <Zap className="w-4 h-4 text-plum-950 fill-plum-950" />
              <span>{isHindi ? '1-क्लिक जज डेमो' : '1-Click Judge Demo'}</span>
              <ArrowRight className="w-4 h-4 text-plum-950" />
            </button>

            <button
              type="button"
              onClick={onGetStarted}
              className="btn-secondary px-5 py-3 text-sm inline-flex items-center gap-2 font-semibold"
            >
              <span>{isHindi ? 'Google से साइन इन' : 'Sign In with Google'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
