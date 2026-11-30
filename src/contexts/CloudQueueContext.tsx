import { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import {
  isOfflineMode,
  subscribeToOfflineMode,
  verifyPublicImageCloud,
  verifyPublicVideoCloud,
  verifyPublicYouTubeCloud,
} from '@/services/ai/router';
import { compressVideoForAI } from '@/services/video/compressor';
import { persistVerificationEvent } from '@/services/firebase/firestore';
import { currentUid } from '@/services/firebase/auth';
import type { ClaimResult } from '@/types';

export type CloudJobType = 'image' | 'video' | 'youtube';
export type CloudJobStatus = 'queued' | 'processing' | 'completed' | 'error';

export type ClaimAnalysisResult = {
  claims: Array<{ id: string; text: string; excerpt: string; safetyFlag: boolean; result: ClaimResult }>;
  overallSummary: string;
};

export interface QueuedCloudJob {
  id: string;
  type: CloudJobType;
  label: string;
  lang: 'en' | 'hi';
  createdAt: string;
  status: CloudJobStatus;
  payload:
    | { type: 'image'; base64: string; mimeType: string }
    | { type: 'video'; file: File }
    | { type: 'youtube'; canonicalUrl: string; videoId: string };
  result?: ClaimAnalysisResult;
  error?: string;
}

interface CloudQueueContextValue {
  isOffline: boolean;
  queuedJobs: QueuedCloudJob[];
  enqueueCloudJob: (
    job: Omit<QueuedCloudJob, 'id' | 'createdAt' | 'status'>
  ) => QueuedCloudJob;
  removeQueuedJob: (id: string) => void;
  clearCompletedJobs: () => void;
  latestCompletedJob: QueuedCloudJob | null;
}

const CloudQueueContext = createContext<CloudQueueContextValue | null>(null);

export function CloudQueueProvider({ children }: { children: ReactNode }) {
  const [isOffline, setIsOffline] = useState<boolean>(() => isOfflineMode());
  const [queuedJobs, setQueuedJobs] = useState<QueuedCloudJob[]>([]);
  const [latestCompletedJob, setLatestCompletedJob] = useState<QueuedCloudJob | null>(null);
  const isFlushingRef = useRef(false);
  const jobsRef = useRef<QueuedCloudJob[]>([]);
  jobsRef.current = queuedJobs;

  useEffect(() => {
    const unsub = subscribeToOfflineMode((offline) => {
      setIsOffline(offline);
    });
    return () => unsub();
  }, []);

  const enqueueCloudJob = useCallback(
    (jobInput: Omit<QueuedCloudJob, 'id' | 'createdAt' | 'status'>): QueuedCloudJob => {
      const job: QueuedCloudJob = {
        ...jobInput,
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toLocaleTimeString(),
        status: 'queued',
      };
      setQueuedJobs((prev) => [job, ...prev]);
      return job;
    },
    []
  );

  const removeQueuedJob = useCallback((id: string) => {
    setQueuedJobs((prev) => prev.filter((j) => j.id !== id));
  }, []);

  const clearCompletedJobs = useCallback(() => {
    setQueuedJobs((prev) => prev.filter((j) => j.status === 'queued' || j.status === 'processing'));
  }, []);

  // Automatically flush queued cloud jobs as soon as Online / Cloud mode is restored
  useEffect(() => {
    if (isOffline || isFlushingRef.current) return;
    const pending = jobsRef.current.filter((j) => j.status === 'queued');
    if (pending.length === 0) return;

    isFlushingRef.current = true;

    (async () => {
      try {
        // Process in FIFO order (oldest first)
        for (const job of [...pending].reverse()) {
          if (isOfflineMode()) break;

          setQueuedJobs((prev) =>
            prev.map((j) => (j.id === job.id ? { ...j, status: 'processing', error: undefined } : j))
          );

          try {
            let result: ClaimAnalysisResult;
            if (job.payload.type === 'youtube') {
              result = await verifyPublicYouTubeCloud(job.payload.canonicalUrl, job.lang);
            } else if (job.payload.type === 'image') {
              result = await verifyPublicImageCloud(
                job.payload.base64,
                job.payload.mimeType,
                undefined,
                job.lang
              );
            } else {
              const compressed = await compressVideoForAI(job.payload.file);
              result = await verifyPublicVideoCloud(
                compressed.base64,
                compressed.mimeType,
                undefined,
                job.lang
              );
            }

            result.claims.forEach((c) => {
              persistVerificationEvent(c.result.verdict, 'ONLY_IN_CLOUD', currentUid()).catch(() => {});
            });

            const completedJob: QueuedCloudJob = { ...job, status: 'completed', result };
            setQueuedJobs((prev) =>
              prev.map((j) => (j.id === job.id ? completedJob : j))
            );
            setLatestCompletedJob(completedJob);
          } catch (err: any) {
            const errMsg = err?.message || 'Cloud verification failed';
            setQueuedJobs((prev) =>
              prev.map((j) => (j.id === job.id ? { ...j, status: 'error', error: errMsg } : j))
            );
          }
        }
      } finally {
        isFlushingRef.current = false;
      }
    })();
  }, [isOffline, queuedJobs.length]);

  return (
    <CloudQueueContext.Provider
      value={{
        isOffline,
        queuedJobs,
        enqueueCloudJob,
        removeQueuedJob,
        clearCompletedJobs,
        latestCompletedJob,
      }}
    >
      {children}
    </CloudQueueContext.Provider>
  );
}

export function useCloudQueue() {
  const ctx = useContext(CloudQueueContext);
  if (!ctx) throw new Error('useCloudQueue must be used inside CloudQueueProvider');
  return ctx;
}
