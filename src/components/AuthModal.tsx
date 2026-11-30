import React, { useState } from 'react';
import { X, Shield, Lock, AlertCircle, ArrowRight, Zap, Mail, KeyRound } from 'lucide-react';
import { signInWithGoogle, signInAsJudge } from '../services/firebase/auth';
import { Language } from '../i18n/translations';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  lang: Language;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, lang }) => {
  const isHindi = lang === 'hi';
  const [judgeEmail, setJudgeEmail] = useState('');
  const [judgePassword, setJudgePassword] = useState('');
  const [isLoading, setIsLoading] = useState<'google' | 'judge' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleJudgeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!judgeEmail.trim() || !judgePassword) {
      setError(isHindi ? 'कृपया जज ईमेल और पासवर्ड दर्ज करें।' : 'Please enter the judge email and password.');
      return;
    }
    setIsLoading('judge');
    setError(null);
    try {
      await signInAsJudge(judgeEmail, judgePassword);
      setJudgePassword('');
      onSuccess();
      onClose();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError(isHindi ? 'गलत ईमेल या पासवर्ड।' : 'Invalid judge email or password.');
      } else if (code === 'auth/too-many-requests') {
        setError(isHindi ? 'बहुत अधिक प्रयास। कृपया कुछ देर बाद प्रयास करें।' : 'Too many attempts. Please wait a moment and try again.');
      } else {
        setError(err.message || (isHindi ? 'जज साइन इन विफल रहा।' : 'Judge sign-in failed.'));
      }
    } finally {
      setIsLoading(null);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading('google');
    setError(null);
    try {
      await signInWithGoogle();
      onSuccess();
      onClose();
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setError(isHindi ? 'लॉगिन विंडो बंद कर दी गई थी।' : 'Sign-in popup was closed before completion.');
      } else if (err.code === 'auth/popup-blocked') {
        setError(isHindi ? 'ब्राउज़र पॉप-अप अवरुद्ध हो गया। कृपया पॉप-अप अनुमति दें।' : 'Browser popup was blocked. Please allow popups to sign in with Google.');
      } else {
        setError(err.message || 'Google sign-in failed. Please try again.');
      }
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition-colors"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              {isHindi ? 'सुरक्षित एक्सेस' : 'Secure Access'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-forest-900 text-white text-xs font-mono font-medium flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-400" />
              {isHindi ? 'गोपनीयता प्रथम' : 'Privacy-First'}
            </span>
          </div>

          <h3 className="heading-xl">
            {isHindi ? 'VeriWell में प्रवेश करें' : 'Enter VeriWell Workspace'}
          </h3>

          <p className="body-sm text-slate-600 leading-relaxed">
            {isHindi
              ? 'हाइब्रिड AI आर्किटेक्चर (जेमिनी नैनो + फायरबेस एआई लॉजिक) को लाइव टेस्ट करें।'
              : 'Experience on-device Gemini Nano paired with Firebase AI Logic.'}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Option 1: Judge Sign In (Authorized Judge Email + Password) */}
        <form onSubmit={handleJudgeLogin} className="p-5 bg-emerald-50/60 border border-emerald-500/25 rounded-2xl space-y-3 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest-900 text-white text-[10px] font-mono font-bold">
              <Zap className="w-3 h-3 text-emerald-400 fill-emerald-400" />
              {isHindi ? 'जज व रिव्यूअर हेतु' : 'JUDGE SIGN IN'}
            </span>
            <span className="text-[11px] font-mono font-bold text-emerald-800">
              {isHindi ? 'अधिकृत खाता' : 'Authorized Only'}
            </span>
          </div>

          <div>
            <div className="heading-sm text-forest-950">
              {isHindi ? 'जज साइन इन' : 'Hackathon Judge Sign In'}
            </div>
            <p className="body-sm text-slate-600 mt-0.5 font-normal">
              {isHindi
                ? 'केवल अधिकृत जज ईमेल से लॉगिन करें।'
                : 'Sign in with the designated judge credentials.'}
            </p>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={judgeEmail}
                onChange={(e) => setJudgeEmail(e.target.value)}
                placeholder={isHindi ? 'जज ईमेल' : 'Judge email'}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={judgePassword}
                onChange={(e) => setJudgePassword(e.target.value)}
                placeholder={isHindi ? 'पासवर्ड' : 'Password'}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading !== null}
            className="w-full btn-emerald py-2.5 px-4 text-xs flex items-center justify-center gap-2 shadow-sm"
          >
            {isLoading === 'judge' ? (
              <span>{isHindi ? 'साइन इन हो रहा है...' : 'Signing In...'}</span>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5 text-white fill-white" />
                <span>{isHindi ? 'जज के रूप में साइन इन करें' : 'Sign In as Judge'}</span>
                <ArrowRight className="w-3.5 h-3.5 ml-auto text-emerald-200" />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[11px] font-bold uppercase text-slate-400 tracking-wider">
            {isHindi ? 'या' : 'or'}
          </span>
        </div>

        {/* Option 2: Sign in with Google */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading !== null}
          className="w-full btn-secondary py-2.5 px-4 text-xs flex items-center justify-center gap-3"
        >
          <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span>
            {isLoading === 'google'
              ? (isHindi ? 'Google से जुड़ रहे हैं...' : 'Connecting to Google...')
              : (isHindi ? 'Google खाते से साइन इन करें' : 'Sign In with Google')}
          </span>
        </button>

        {/* Security Footnote */}
        <div className="pt-2 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-500 font-medium leading-tight">
            <Shield className="w-3 h-3 inline text-emerald-600 mr-1" />
            {isHindi
              ? 'आपकी व्यक्तिगत स्वास्थ्य चिंताएं हमेशा डिवाइस पर ही रहती हैं (0KB बाहर भेजा जाता है)।'
              : 'Your personal health thoughts remain on-device with Gemini Nano. 0KB sent to server.'}
          </p>
        </div>
      </div>
    </div>
  );
};
