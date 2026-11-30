import { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  Activity,
  BookOpen,
  AlertCircle,
  Heart,
  Users,
  Layers,
  LogOut,
  Zap,
  Globe,
  ArrowRight,
  User as UserIcon,
  Menu,
  X,
  Cpu,
  ShieldCheck,
  HeartPulse,
} from 'lucide-react';
import { ClaimLab } from './components/ClaimLab';
import { BeliefEngine } from './components/BeliefEngine';
import { HybridMonitor } from './components/HybridMonitor';
import { EvidenceStories } from './components/EvidenceStories';
import { FamilyBridge } from './components/FamilyBridge';
import { PrivacyBoundaryVisualizer } from './components/PrivacyBoundaryVisualizer';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { VeriWellLogo } from './components/VeriWellLogo';
import { VoiceOrb } from './components/VoiceOrb';
import { Component as BgGradient } from '@/components/ui/bg-gredient';
import { VoiceCommandProvider, useVoiceCommand } from './contexts/VoiceCommandContext';
import { CloudQueueProvider, useCloudQueue } from './contexts/CloudQueueContext';
import { consumeNativeSharedText } from './lib/capacitorBridge';
import { subscribeToAuth, signOutUser, isAuthorizedJudgeEmail, AuthUser } from './services/firebase/auth';
import { translations, Language } from './i18n/translations';

type WorkspaceTab = 'claim-lab' | 'belief-engine' | 'family-bridge' | 'stories' | 'monitor';
type ViewMode = 'landing' | 'workspace';

export function App() {
  return (
    <CloudQueueProvider>
      <VoiceCommandProvider>
        <AppInner />
      </VoiceCommandProvider>
    </CloudQueueProvider>
  );
}

function AppInner() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const savedUser = localStorage.getItem('veriwell_auth_user');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        if (u && !u.isAnonymous) return 'workspace';
      }
      const savedMode = localStorage.getItem('veriwell_view_mode');
      if (savedMode === 'workspace') return 'workspace';
    } catch {}
    return 'landing';
  });
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('claim-lab');
  const [lang, setLang] = useState<Language>('en');
  const [showArchVisualizer, setShowArchVisualizer] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [selectedClaimForBelief, setSelectedClaimForBelief] = useState<{
    claimText: string;
    evidenceExcerpt: string;
  } | null>(null);
  const [pendingSharedInput, setPendingSharedInput] = useState<string | null>(() => consumeNativeSharedText());

  const t = translations[lang];
  const isHindi = lang === 'hi';
  const { isOffline, queuedJobs } = useCloudQueue();
  const pendingQueueCount = queuedJobs.filter((j) => j.status === 'queued' || j.status === 'processing').length;

  // ── Voice command navigation & context sync ───────────────────────────────
  const { registerNavigate, setAppContext } = useVoiceCommand();
  useEffect(() => {
    setAppContext({ viewMode, activeTab });
  }, [viewMode, activeTab, setAppContext]);

  useEffect(() => {
    const unregister = registerNavigate((tab) => {
      if (tab === 'home') {
        setViewMode('landing');
        try {
          localStorage.setItem('veriwell_view_mode', 'landing');
        } catch {}
        return;
      }
      setViewMode('workspace');
      try {
        localStorage.setItem('veriwell_view_mode', 'workspace');
      } catch {}
      setActiveTab(tab as WorkspaceTab);
      setIsMobileSidebarOpen(false);
    });
    return () => unregister();
  }, [registerNavigate]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setCurrentUser(user);
      if (user && !user.isAnonymous) {
        setViewMode('workspace');
        try {
          localStorage.setItem('veriwell_view_mode', 'workspace');
        } catch {}
      }
    });
    return () => unsubscribe();
  }, []);

  // Listen for Android Share Sheet intents (warm resume or cold start)
  useEffect(() => {
    const initial = consumeNativeSharedText();
    if (initial) setPendingSharedInput(initial);

    const onSharedIntent = (e: Event) => {
      const detail = (e as CustomEvent<{ text?: string }>).detail;
      const txt = detail?.text?.trim() || consumeNativeSharedText();
      if (txt) setPendingSharedInput(txt);
    };
    window.addEventListener('veriwell:shared-intent', onSharedIntent);
    return () => window.removeEventListener('veriwell:shared-intent', onSharedIntent);
  }, []);

  // Route shared link/text straight into ClaimLab (or AuthModal if not signed in yet)
  useEffect(() => {
    if (!pendingSharedInput) return;
    if (currentUser && !currentUser.isAnonymous) {
      setViewMode('workspace');
      setActiveTab('claim-lab');
      setIsMobileSidebarOpen(false);
    } else {
      setIsAuthModalOpen(true);
    }
  }, [pendingSharedInput, currentUser]);

  const handleSelectClaimForBelief = (claimText: string, evidenceExcerpt: string) => {
    setSelectedClaimForBelief({ claimText, evidenceExcerpt });
    setActiveTab('belief-engine');
    setViewMode('workspace');
    setIsMobileSidebarOpen(false);
  };

  // Judge Sign-In: if already authenticated, open workspace; otherwise open AuthModal
  const handleJudgeDirectLaunch = () => {
    if (currentUser && !currentUser.isAnonymous) {
      setViewMode('workspace');
      setActiveTab('claim-lab');
      setIsMobileSidebarOpen(false);
      return;
    }
    setIsAuthModalOpen(true);
  };

  // Direct feature launch from landing cards (requires sign-in)
  const handleLaunchFeature = (tab: WorkspaceTab) => {
    if (!currentUser || currentUser.isAnonymous) {
      setIsAuthModalOpen(true);
      return;
    }
    setActiveTab(tab);
    setViewMode('workspace');
    setIsMobileSidebarOpen(false);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setViewMode('landing');
    try {
      localStorage.removeItem('veriwell_view_mode');
      localStorage.removeItem('veriwell_auth_user');
    } catch {}
    setIsMobileSidebarOpen(false);
  };

  const isSignedIn = Boolean(currentUser && !currentUser.isAnonymous);
  const isJudge = Boolean(isSignedIn && isAuthorizedJudgeEmail(currentUser?.email));
  const isGoogleUser = Boolean(isSignedIn && currentUser?.email && !isJudge);

  const getUserDisplayName = () => {
    if (isGoogleUser) {
      if (currentUser?.displayName && currentUser.displayName.trim() !== '') {
        return currentUser.displayName;
      }
      if (currentUser?.email) {
        const emailPrefix = currentUser.email.split('@')[0];
        return emailPrefix
          .split(/[._-]/)
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(' ');
      }
      return 'Google User';
    }
    if (isJudge) {
      return isHindi ? 'जज डेमो' : 'Judge Demo';
    }
    return currentUser?.displayName || (isHindi ? 'अतिथि मरीज' : 'Guest Patient');
  };

  const navItems: Array<{ id: WorkspaceTab; label: string; icon: typeof Shield }> = [
    { id: 'claim-lab', label: t.tabs.claimLab, icon: Shield },
    { id: 'belief-engine', label: t.tabs.beliefEngine, icon: Lock },
    { id: 'family-bridge', label: t.tabs.familyBridge, icon: Users },
    { id: 'stories', label: t.tabs.stories, icon: BookOpen },
    { id: 'monitor', label: t.tabs.monitor, icon: Activity },
  ];

  // ─── WORKSPACE DASHBOARD VIEW (Left Sidebar + Right Content Canvas) ───
  if (viewMode === 'workspace') {
    const SidebarContent = (
      <div className="flex flex-col justify-between h-full bg-white p-5">
        <div className="space-y-6">
          {/* Top User Profile Header (Reference-Aligned) */}
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-plum-100">
            <div className="flex items-center gap-3 min-w-0">
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt="User Avatar"
                  className="w-10 h-10 rounded-full border border-plum-200 object-cover flex-shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : isGoogleUser ? (
                <div className="w-10 h-10 rounded-full bg-plum-950 text-lime-400 flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {getUserDisplayName().charAt(0).toUpperCase()}
                </div>
              ) : isJudge ? (
                <div className="w-10 h-10 rounded-full bg-lime-100 text-plum-950 border border-lime-300 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-4 h-4 fill-lime-500 text-plum-950" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-plum-100 text-plum-800 flex items-center justify-center flex-shrink-0">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}

              <div className="min-w-0">
                <div className="font-bold text-sm text-plum-950 truncate">
                  {getUserDisplayName()}
                </div>
                <div className="text-[11px] text-plum-500 truncate">
                  {isGoogleUser && currentUser?.email
                    ? currentUser.email
                    : isJudge
                    ? (isHindi ? 'हैकाथॉन मूल्यांकन सत्र' : 'Evaluator Session')
                    : (isHindi ? 'ऑन-डिवाइस प्राइवेट सत्र' : 'On-Device Session')}
                </div>
                <span className="inline-block mt-0.5 text-[10px] font-semibold text-magenta-600">
                  {isGoogleUser ? 'Verified' : 'Hybrid AI'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (isMobileSidebarOpen) {
                  setIsMobileSidebarOpen(false);
                } else {
                  setViewMode('landing');
                }
              }}
              title={isMobileSidebarOpen ? 'Close menu' : 'Return to Public Site'}
              className="p-1.5 rounded-lg text-plum-400 hover:text-plum-950 hover:bg-plum-50 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Vertical Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all text-left ${
                    isActive
                      ? 'bg-plum-100/80 text-plum-950 font-semibold border border-plum-200/60 shadow-subtle'
                      : 'text-plum-700 hover:bg-plum-50 hover:text-plum-950 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-magenta-600' : 'text-plum-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

            <div className="pt-3 mt-3 border-t border-plum-100 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setShowArchVisualizer(!showArchVisualizer);
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all text-left ${
                  showArchVisualizer
                    ? 'bg-lime-100/80 text-plum-950 font-semibold border border-lime-300/70'
                    : 'text-plum-700 hover:bg-plum-50 hover:text-plum-950 border border-transparent'
                }`}
              >
                <Layers className={`w-4 h-4 flex-shrink-0 ${showArchVisualizer ? 'text-lime-700' : 'text-plum-500'}`} />
                <span className="truncate">{isHindi ? 'आर्किटेक्चर व्यू' : 'Architecture View'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setViewMode('landing');
                  setIsMobileSidebarOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-plum-700 hover:bg-plum-50 hover:text-plum-950 transition-all text-left"
              >
                <Globe className="w-4 h-4 flex-shrink-0 text-plum-500" />
                <span className="truncate">{isHindi ? 'मुख्य वेबसाइट' : 'Public Website'}</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom Privacy Status Card + Sign Out Button (Reference-Aligned) */}
        <div className="space-y-3 pt-4 border-t border-plum-100">
          <div className="bg-plum-50/90 border border-plum-100 rounded-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-plum-600">
              <span>{isHindi ? 'क्लाउड डेटा लीकेज' : 'Private Data Egress'}</span>
              <ShieldCheck className="w-4 h-4 text-lime-600" />
            </div>
            <div className="text-2xl font-bold text-plum-950 tracking-tight">0 KB</div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="btn-magenta w-full py-2.5 px-4 text-xs font-semibold gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isHindi ? 'साइन आउट' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
    );

    return (
      <div className="min-h-screen flex flex-col lg:flex-row bg-plum-50/50 selection:bg-lime-200 selection:text-plum-950 font-sans">
        {/* Desktop Fixed Left Sidebar */}
        <aside className="hidden lg:block w-72 flex-shrink-0 border-r border-plum-100 bg-white sticky top-0 h-screen z-30">
          {SidebarContent}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-plum-950/40 backdrop-blur-xs"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] h-full bg-white shadow-2xl z-10">
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Right Side Content Column */}
        <div className="flex-1 min-w-0 flex flex-col relative isolate">
          <BgGradient
            gradientFrom="#ffffff"
            gradientTo="#f3e8ff"
            gradientSize="135% 125%"
            gradientPosition="80% 10%"
            gradientStop="45%"
          />

          {/* Top Lime-Magenta Hairline */}
          <div className="h-1 bg-gradient-to-r from-lime-400 via-mint-500 to-magenta-600" />

          {/* Emergency Banner */}
          <div className="bg-rose-50/90 text-rose-900 border-b border-rose-200/70 px-4 py-1.5 text-[11px] font-medium text-center flex items-center justify-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
            <span>{t.emergencyBanner}</span>
          </div>

          {/* Right-Side Top Greeting Header Bar */}
          <header className="bg-white/90 backdrop-blur-md border-b border-plum-100 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-plum-200 text-plum-800 hover:bg-plum-50"
                title="Open Navigation"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold text-plum-950 truncate">
                    {isHindi ? `नमस्ते, ${getUserDisplayName()}` : `Welcome back, ${getUserDisplayName()}`}
                  </h1>
                  <HeartPulse className="w-4 h-4 text-magenta-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-plum-600 truncate">
                  {isHindi
                    ? 'क्लाउड में दावों की जांच करें, निजी चिंताएं डिवाइस पर सुरक्षित रखें।'
                    : 'Verify viral claims in the cloud, keep personal health fears on-device.'}
                </p>
              </div>
            </div>

            {/* Right Controls: Language Switcher + Architecture Toggle + Status Pill */}
            <div className="flex items-center gap-2.5 flex-shrink-0">
              <div className="flex items-center gap-0.5 bg-plum-50 p-1 rounded-lg border border-plum-200/80 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    lang === 'en' ? 'bg-white text-plum-950 shadow-sm font-semibold' : 'text-plum-600 hover:text-plum-950'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('hi')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    lang === 'hi' ? 'bg-white text-plum-950 shadow-sm font-semibold' : 'text-plum-600 hover:text-plum-950'
                  }`}
                >
                  हिन्दी
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('monitor')}
                className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-subtle text-xs font-semibold transition-colors ${
                  isOffline
                    ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                    : 'bg-white border-plum-200/80 text-plum-950 hover:bg-plum-50'
                }`}
                title={isOffline ? 'On-Device Only Mode (click to open Hybrid Monitor)' : 'Hybrid AI Active'}
              >
                <Cpu className={`w-3.5 h-3.5 ${isOffline ? 'text-amber-600' : 'text-lime-600'}`} />
                <span>
                  {isOffline
                    ? isHindi
                      ? 'ऑफलाइन (ऑन-डिवाइस)'
                      : 'On-Device Only'
                    : isHindi
                    ? 'हाइब्रिड AI सक्रिय'
                    : 'Hybrid AI Active'}
                </span>
                {pendingQueueCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold">
                    {pendingQueueCount}
                  </span>
                )}
              </button>
            </div>
          </header>

          {/* Main Dashboard Workspace Panel */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {showArchVisualizer && (
              <div className="transition-all duration-300 animate-fade-in">
                <PrivacyBoundaryVisualizer lang={lang} />
              </div>
            )}

            <div key={activeTab} className="animate-fade-in">
              {activeTab === 'claim-lab' && (
                <ClaimLab
                  onSelectClaimForBelief={handleSelectClaimForBelief}
                  lang={lang}
                  sharedInput={pendingSharedInput}
                  onConsumeSharedInput={() => setPendingSharedInput(null)}
                />
              )}

              {activeTab === 'belief-engine' && (
                <BeliefEngine
                  initialClaimText={selectedClaimForBelief?.claimText}
                  initialEvidenceExcerpt={selectedClaimForBelief?.evidenceExcerpt}
                  lang={lang}
                />
              )}

              {activeTab === 'family-bridge' && (
                <FamilyBridge lang={lang} />
              )}

              {activeTab === 'stories' && (
                <EvidenceStories lang={lang} />
              )}

              {activeTab === 'monitor' && (
                <HybridMonitor lang={lang} />
              )}
            </div>
          </main>
        </div>

        {/* Auth Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => {
            setViewMode('workspace');
            setActiveTab('claim-lab');
          }}
          lang={lang}
        />

        {/* Voice Orb — floating bottom-center */}
        <VoiceOrb lang={lang} />
      </div>
    );
  }

  // ─── PUBLIC LANDING WEBSITE VIEW ───
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white flex flex-col selection:bg-lime-200 selection:text-plum-950 font-sans">
      {/* Top Lime-Magenta Accent Hairline */}
      <div className="h-1 bg-gradient-to-r from-lime-400 via-mint-500 to-magenta-600" />

      {/* Top Emergency Safety Banner */}
      <div className="bg-rose-50/90 text-rose-900 border-b border-rose-200/70 px-4 py-1.5 text-[11px] font-medium text-center flex items-center justify-center gap-2">
        <AlertCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
        <span>{t.emergencyBanner}</span>
      </div>

      {/* Main Public Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-plum-100 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <a href="#" className="hover:opacity-90 transition-opacity min-w-0 flex-shrink">
            <VeriWellLogo
              size="md"
              showText={true}
              showBadge={true}
              badgeText="Hybrid AI"
              subtitle={isHindi ? 'क्लीनिकल साक्ष्य · ऑन-डिवाइस प्राइवेसी' : 'Clinical Truth · On-Device Privacy'}
            />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-plum-900">
            <a href="#how-it-works" className="hover:text-magenta-600 transition-colors">
              {isHindi ? 'कार्यप्रणाली' : 'How It Works'}
            </a>
            <a href="#features" className="hover:text-magenta-600 transition-colors">
              {isHindi ? 'सुविधाएं' : 'Modules'}
            </a>
            <a href="#clinical-evidence" className="hover:text-magenta-600 transition-colors">
              {isHindi ? 'WHO साक्ष्य' : 'Clinical Grounding'}
            </a>
            <a href="#specs" className="hover:text-magenta-600 transition-colors">
              {isHindi ? 'स्पेक्स' : 'Tech Specs'}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center gap-0.5 bg-plum-50 p-1 rounded-lg border border-plum-200/80 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  lang === 'en' ? 'bg-white text-plum-950 shadow-sm font-semibold' : 'text-plum-600 hover:text-plum-950'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  lang === 'hi' ? 'bg-white text-plum-950 shadow-sm font-semibold' : 'text-plum-600 hover:text-plum-950'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleJudgeDirectLaunch}
                className="btn-mint py-2 px-3.5 text-xs inline-flex items-center gap-1.5"
                title="Authorized Judge Sign In"
              >
                <Zap className="w-3.5 h-3.5 text-plum-950 fill-plum-950" />
                <span className="hidden sm:inline">{isHindi ? 'जज साइन इन' : 'Judge Sign In'}</span>
              </button>

              {isSignedIn ? (
                <div className="flex items-center gap-2">
                  {isGoogleUser && (
                    <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-lime-50 border border-lime-300 rounded-lg text-xs font-semibold text-plum-950">
                      {currentUser?.photoURL ? (
                        <img src={currentUser.photoURL} alt="" className="w-4 h-4 rounded-full" referrerPolicy="no-referrer" />
                      ) : (
                        <UserIcon className="w-3.5 h-3.5 text-plum-700" />
                      )}
                      <span className="truncate max-w-[120px]">{getUserDisplayName()}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewMode('workspace')}
                    className="btn-magenta py-2 px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    <span>{isHindi ? 'वर्कस्पेस' : 'Console'}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="btn-magenta py-2 px-4 text-xs inline-flex items-center gap-1.5"
                >
                  <span>{isHindi ? 'साइन इन' : 'Get Started'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        <div className="animate-fade-in">
          <LandingPage
            lang={lang}
            onGetStarted={() => setIsAuthModalOpen(true)}
            onJudgeDirectLaunch={handleJudgeDirectLaunch}
            onLaunchFeature={handleLaunchFeature}
            isLoggedIn={isSignedIn}
          />
        </div>
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setViewMode('workspace');
          setActiveTab('claim-lab');
        }}
        lang={lang}
      />

      <footer className="border-t border-plum-100 bg-white py-6 text-center text-xs text-plum-600 font-medium space-y-1">
        <p className="flex items-center justify-center gap-1">
          Built for <strong className="text-plum-950 font-bold">#BuildHybridAI 2026</strong> with Google Firebase AI Logic & Chrome Gemini Nano.
        </p>
        <p className="flex items-center justify-center gap-1 text-[11px] text-plum-500">
          Powered by Antigravity <Heart className="w-3.5 h-3.5 text-magenta-600 inline fill-magenta-600" /> Apache-2.0 Open Source.
        </p>
      </footer>
    </div>
  );
}

export default App;
