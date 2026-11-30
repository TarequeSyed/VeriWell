import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;

// Single-threaded @ffmpeg/core (no COOP/COEP headers required — preserves Google Sign-In popups)
const CORE_BASE_URL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (ffmpegLoadPromise) return ffmpegLoadPromise;

  ffmpegLoadPromise = (async () => {
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await ffmpegLoadPromise;
  } catch (err) {
    ffmpegLoadPromise = null;
    throw err;
  }
}

export interface CompressedVideoResult {
  base64: string;
  mimeType: string;
  originalBytes: number;
  compressedBytes: number;
  wasCompressed: boolean;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode(...slice));
  }
  return btoa(chunks.join(''));
}

/**
 * Compresses an MP4/WebM video in-browser using single-threaded ffmpeg.wasm.
 * Targets 1 fps, max 480px width, 32kbps mono 16kHz audio, and max 90s duration
 * so Gemini multimodal token usage and payload size stay minimal.
 */
export async function compressVideoForAI(
  file: File,
  onProgress?: (percent: number, stage: 'loading' | 'compressing') => void
): Promise<CompressedVideoResult> {
  const originalBytes = file.size;

  try {
    onProgress?.(5, 'loading');
    const ffmpeg = await getFFmpeg();

    const progressHandler = ({ progress }: { progress: number }) => {
      const pct = Math.min(98, Math.max(10, Math.round(progress * 100)));
      onProgress?.(pct, 'compressing');
    };
    ffmpeg.on('progress', progressHandler);

    const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4';
    const inputName = `input.${ext}`;
    const outputName = 'output_ai.mp4';

    await ffmpeg.writeFile(inputName, await fetchFile(file));
    onProgress?.(15, 'compressing');

    // Token-optimized transcode: max 90s, 1 fps, max 480w, 16kHz mono 32kbps AAC audio
    await ffmpeg.exec([
      '-i', inputName,
      '-t', '90',
      '-vf', "scale='min(480,iw)':-2,fps=1",
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '32',
      '-c:a', 'aac',
      '-b:a', '32k',
      '-ac', '1',
      '-ar', '16000',
      '-movflags', '+faststart',
      '-y',
      outputName,
    ]);

    const data = await ffmpeg.readFile(outputName);
    const outBytes = data instanceof Uint8Array ? data : new TextEncoder().encode(data);

    // Cleanup virtual FS
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
    ffmpeg.off('progress', progressHandler);

    onProgress?.(100, 'compressing');

    return {
      base64: uint8ArrayToBase64(outBytes),
      mimeType: 'video/mp4',
      originalBytes,
      compressedBytes: outBytes.byteLength,
      wasCompressed: true,
    };
  } catch (err) {
    // Fallback if WASM fails to load and file is already small enough for inlineData
    if (originalBytes <= 12 * 1024 * 1024) {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      return {
        base64: uint8ArrayToBase64(bytes),
        mimeType: file.type || 'video/mp4',
        originalBytes,
        compressedBytes: originalBytes,
        wasCompressed: false,
      };
    }
    throw new Error(
      `Video compression failed (${err instanceof Error ? err.message : 'unknown error'}). Please upload a clip under 12 MB.`
    );
  }
}
