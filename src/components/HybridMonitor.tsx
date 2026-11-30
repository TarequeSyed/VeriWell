import React, { useState, useEffect } from 'react';
import { Activity, Cpu, Cloud, CheckCircle, XCircle, Clock, ShieldCheck, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { subscribeToTraces, checkOnDeviceAvailability, setOfflineSimulation, getOfflineSimulation } from '../services/ai/router';
import { InferenceTrace } from '../types';
import { translations, Language } from '../i18n/translations';

interface HybridMonitorProps {
  lang?: Language;
}

export const HybridMonitor: React.FC<HybridMonitorProps> = ({ lang = 'en' }) => {
  const t = translations[lang].monitor;

  const [traces, setTraces] = useState<InferenceTrace[]>([]);
  const [deviceStatus, setDeviceStatus] = useState<'available' | 'downloadable' | 'unavailable'>('unavailable');
  const [isChecking, setIsChecking] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(getOfflineSimulation());

  useEffect(() => {
    // Monitor online/offline status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    checkAvailability();

    // Subscribe to AI Router inference traces
    const unsubscribe = subscribeToTraces((newTrace) => {
      setTraces((prev) => [newTrace, ...prev]);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, []);

  const checkAvailability = async () => {
    setIsChecking(true);
    const status = await checkOnDeviceAvailability();
    setDeviceStatus(status);
    setIsChecking(false);
  };

  const toggleOfflineSimulation = () => {
    const nextState = !isSimulatedOffline;
    setIsSimulatedOffline(nextState);
    setOfflineSimulation(nextState);
  };

  return (
    <div className="space-y-8 w-full max-w-6xl mx-auto">
      {/* Top Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* On-Device Status */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card">
          <div className="flex items-center justify-between">
            <span className="eyebrow">{t.localNanoTitle}</span>
            <Cpu className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${deviceStatus === 'available' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className="text-xl font-mono font-bold text-forest-950 capitalize">{deviceStatus}</span>
          </div>
          <p className="text-[11px] font-mono text-slate-500 font-medium">
            {t.promptApiSub}
          </p>
        </div>

        {/* Cloud AI Status */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card">
          <div className="flex items-center justify-between">
            <span className="eyebrow">{t.cloudAiTitle}</span>
            <Cloud className="w-5 h-5 text-sky-600" />
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${(!isSimulatedOffline && isOnline) ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            <span className="text-xl font-mono font-bold text-forest-950">{(!isSimulatedOffline && isOnline) ? (lang === 'hi' ? 'कनेक्टेड' : 'Connected') : (lang === 'hi' ? 'ऑफलाइन' : 'Offline')}</span>
          </div>
          <p className="text-[11px] font-mono text-slate-500 font-medium">
            {t.cloudAiSub}
          </p>
        </div>

        {/* Total Inferences */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-card">
          <div className="flex items-center justify-between">
            <span className="eyebrow">{t.inferencesTitle}</span>
            <Activity className="w-5 h-5 text-forest-900" />
          </div>
          <div className="text-3xl font-mono font-black text-forest-950">
            {traces.length}
          </div>
          <p className="text-[11px] font-mono text-slate-500 font-medium">
            {traces.filter(t => t.actualSource === 'ON_DEVICE').length} {lang === 'hi' ? 'ऑन-डिवाइस' : 'on-device'} | {traces.filter(t => t.actualSource === 'IN_CLOUD').length} {lang === 'hi' ? 'क्लाउड' : 'cloud'}
          </p>
        </div>

        {/* Judge Testing: Offline Simulator Toggle */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 flex flex-col justify-between shadow-card">
          <div className="flex items-center justify-between">
            <span className="eyebrow">{t.offlineSimTitle}</span>
            {isSimulatedOffline ? <WifiOff className="w-5 h-5 text-rose-600" /> : <Wifi className="w-5 h-5 text-emerald-600" />}
          </div>
          <div>
            <button
              type="button"
              onClick={toggleOfflineSimulation}
              className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                isSimulatedOffline
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {isSimulatedOffline ? t.offlineSimButtonOn : t.offlineSimButtonOff}
            </button>
          </div>
          <p className="text-[10px] text-slate-500 font-medium leading-tight">
            {t.offlineSimSub}
          </p>
        </div>
      </div>

      {/* Hardware & Diagnostics Details */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="heading-md flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" /> {t.archTitle}
          </h3>
          <button
            type="button"
            onClick={checkAvailability}
            disabled={isChecking}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} /> {t.refreshButton}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-1.5 shadow-subtle">
            <div className="heading-sm flex items-center gap-1.5 text-forest-950">
              <Cpu className="w-4 h-4 text-emerald-700" /> {t.privateDomainTitle}
            </div>
            <p className="body-sm text-slate-600 font-normal">
              {t.privateDomainDesc}
            </p>
          </div>

          <div className="p-4 bg-sky-50/50 rounded-xl border border-sky-200 space-y-1.5 shadow-subtle">
            <div className="heading-sm flex items-center gap-1.5 text-forest-950">
              <Cloud className="w-4 h-4 text-sky-700" /> {t.publicDomainTitle}
            </div>
            <p className="body-sm text-slate-600 font-normal">
              {t.publicDomainDesc}
            </p>
          </div>
        </div>
      </div>

      {/* Live Trace Logs */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-card">
        <h3 className="heading-md flex items-center gap-2 pb-3 border-b border-slate-100">
          <Clock className="w-5 h-5 text-slate-700" /> {t.liveTelemetryTitle}
        </h3>

        {traces.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm font-normal italic">
            {t.noTraces}
          </div>
        ) : (
          <div className="space-y-3">
            {traces.map((trace) => (
              <div
                key={trace.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-subtle"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{trace.task}</span>
                    <span className="text-slate-500 font-mono text-[11px] font-medium">{trace.timestamp}</span>
                  </div>
                  {trace.details && (
                    <p className="text-slate-600 text-xs font-normal">{trace.details}</p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-md font-bold shadow-subtle">
                    {trace.elapsedMs} ms
                  </span>

                  {trace.actualSource === 'ON_DEVICE' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-xs font-bold flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5" /> ON_DEVICE
                    </span>
                  ) : trace.actualSource === 'IN_CLOUD' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 font-mono text-xs font-bold flex items-center gap-1">
                      <Cloud className="w-3.5 h-3.5" /> IN_CLOUD
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-mono text-xs">
                      UNKNOWN
                    </span>
                  )}

                  {trace.outcome === 'ok' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
