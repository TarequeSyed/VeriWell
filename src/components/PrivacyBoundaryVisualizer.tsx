import React from 'react';
import { Lock, Cloud, ShieldCheck, ArrowRight, CheckCircle2, Cpu, Database } from 'lucide-react';
import { translations, Language } from '../i18n/translations';

interface PrivacyBoundaryVisualizerProps {
  lang?: Language;
}

export const PrivacyBoundaryVisualizer: React.FC<PrivacyBoundaryVisualizerProps> = ({ lang = 'en' }) => {
  const t = translations[lang].privacyVisualizer;

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 space-y-6 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-forest-900 text-white text-xs font-mono font-medium">
              {t.tag}
            </span>
            <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1 font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {t.activeStatus}
            </span>
          </div>
          <h3 className="heading-xl mt-1.5">
            {t.title}
          </h3>
        </div>
        <p className="body-sm max-w-xs text-slate-500">
          {t.desc}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
        {/* On-Device Private Domain */}
        <div className="bg-emerald-50/50 border border-emerald-500/25 rounded-2xl p-6 space-y-4 relative shadow-subtle">
          <div className="absolute top-0 right-0 bg-emerald-700 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1 font-mono">
            <Lock className="w-3 h-3" /> {t.privateBadge}
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
              <Cpu className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h4 className="heading-sm text-forest-950">{t.privateTitle}</h4>
              <p className="text-xs font-mono text-emerald-800 font-semibold">{t.privateSub}</p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-700">
            <div className="eyebrow text-slate-500">{t.privateOperationsTitle}</div>
            <ul className="space-y-1.5 list-disc list-inside text-slate-700 font-normal">
              {t.privateOperations.map((op, i) => (
                <li key={i}>{op}</li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-emerald-200/60 flex items-center justify-between text-[11px] font-semibold text-slate-600 font-mono">
            <span>{t.privateModel}</span>
            <span className="text-emerald-700 uppercase tracking-wider font-bold">{t.privateCapability}</span>
          </div>
        </div>

        {/* Cloud Public Domain */}
        <div className="bg-sky-50/50 border border-sky-500/25 rounded-2xl p-6 space-y-4 relative shadow-subtle">
          <div className="absolute top-0 right-0 bg-sky-700 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1 font-mono">
            <Cloud className="w-3 h-3" /> {t.cloudBadge}
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-50 text-sky-700 rounded-xl border border-sky-200">
              <Database className="w-5 h-5 text-sky-700" />
            </div>
            <div>
              <h4 className="heading-sm text-forest-950">{t.cloudTitle}</h4>
              <p className="text-xs font-mono text-sky-800 font-semibold">{t.cloudSub}</p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-700">
            <div className="eyebrow text-slate-500">{t.cloudOperationsTitle}</div>
            <ul className="space-y-1.5 list-disc list-inside text-slate-700 font-normal">
              {t.cloudOperations.map((op, i) => (
                <li key={i}>{op}</li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-sky-200/60 flex items-center justify-between text-[11px] font-semibold text-slate-600 font-mono">
            <span>{t.cloudModel}</span>
            <span className="text-sky-700 uppercase tracking-wider font-bold">{t.cloudPlatform}</span>
          </div>
        </div>
      </div>

      {/* Security Statement Footer */}
      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-700 font-normal">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>
            <strong className="text-slate-900">{t.assuranceTitle}</strong> {t.assuranceDesc}
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-mono font-medium flex items-center gap-1 flex-shrink-0">
          <span>Local Device</span> <ArrowRight className="w-3.5 h-3.5 inline" /> <span>Firebase AI Logic</span>
        </div>
      </div>
    </div>
  );
};
