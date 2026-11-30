export interface ParsedYouTubeUrl {
  videoId: string;
  canonicalUrl: string;
  isShort: boolean;
}

export const MAX_YOUTUBE_DURATION_SEC = 600;

/**
 * Extracts a 11-character YouTube video ID from watch, youtu.be, shorts, or embed URLs.
 */
export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    let videoId: string | null = null;
    let isShort = false;

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/')[2] || null;
        isShort = true;
      } else if (url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.split('/')[2] || null;
      } else if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      }
    }

    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return {
      videoId,
      canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      isShort,
    };
  } catch {
    return null;
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<any> | null = null;

function loadYouTubeIframeApi(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }

    setTimeout(() => {
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error('YouTube IFrame API timeout'));
      }
    }, 6000);
  });

  return ytApiPromise;
}

/**
 * Checks the duration of a public YouTube video using the YouTube IFrame Player API.
 * Returns duration in seconds, or null if blocked/unavailable.
 */
export async function getYouTubeDurationSeconds(videoId: string): Promise<number | null> {
  try {
    const YT = await loadYouTubeIframeApi();
    return await new Promise<number | null>((resolve) => {
      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.width = '1px';
      container.style.height = '1px';
      document.body.appendChild(container);

      const playerDiv = document.createElement('div');
      container.appendChild(playerDiv);

      let settled = false;
      const cleanup = (val: number | null) => {
        if (settled) return;
        settled = true;
        try {
          player?.destroy?.();
        } catch {
          // ignore
        }
        container.remove();
        resolve(val);
      };

      const timer = setTimeout(() => cleanup(null), 5000);

      const player = new YT.Player(playerDiv, {
        videoId,
        events: {
          onReady: (event: any) => {
            clearTimeout(timer);
            const dur = Number(event?.target?.getDuration?.() || 0);
            cleanup(dur > 0 ? dur : null);
          },
          onError: () => {
            clearTimeout(timer);
            cleanup(null);
          },
        },
      });
    });
  } catch {
    return null;
  }
}
