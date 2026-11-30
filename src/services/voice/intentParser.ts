/**
 * Voice Intent Parser
 *
 * Single Gemini call that handles BOTH cases:
 *   1. App commands  → { type: "command", action, source, payload, lang }
 *   2. Conversations / Fact-based Q&A / Follow-ups → { type: "answer", text, lang }
 *
 * Uses Firebase AI Logic (`firebase/ai` + `GoogleAIBackend`) matching `router.ts`:
 *   • Gemini Nano (ONLY_ON_DEVICE) first — fast, free, no cloud quota
 *   • Cloud Gemini (`gemini-3.5-flash-lite` → `gemini-3.5-flash`) for rich Q&A & fallback
 *   • Keyword fallback only if both AI paths are offline/unavailable
 */

import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';
import { app as firebaseApp, initAppCheck } from '@/services/firebase/config';
import { ensureAnonymousAuth } from '@/services/firebase/auth';
import type { VoiceAction, VoiceAppContext, VoiceCommand } from '@/contexts/VoiceCommandContext';

initAppCheck();
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
const CLOUD_MODEL_NAME = import.meta.env.VITE_FIREBASE_AI_CLOUD_MODEL || 'gemini-3.5-flash-lite';

// ── Response types ────────────────────────────────────────────────────────────

export type VoiceIntentResult =
  | { type: 'command'; cmd: VoiceCommand }
  | { type: 'answer'; text: string; lang: 'en' | 'hi' };

export interface VoiceTurn {
  role: 'user' | 'assistant';
  text: string;
}

// ── System prompt ─────────────────────────────────────────────────────────────

const BASE_SYSTEM_PROMPT = `You are VeriWell's helpful, knowledgeable voice assistant — an AI health misinformation fact-checker and everyday assistant.

Decide whether the user is giving a COMMAND (wants to navigate or run a tool on a link/file/text) or asking a QUESTION (fact-based question, health/nutrition question, "will mixing X and Y...", follow-up, or general chat).

━━ If it is a COMMAND, respond with this JSON:
{"type":"command","action":"<action>","source":"<clipboard|spoken>","payload":"<url or text, or empty>","lang":"<en|hi>"}

Available actions:
  verify_youtube      → user wants to verify/check a YouTube video, Shorts, YT link, or video link
  verify_video        → user wants to upload a local video file (.mp4/.mov/.webm)
  verify_image        → user wants to upload a screenshot or image
  verify_text         → user explicitly asks to verify/fact-check a forwarded message or text claim in Claim Lab
  open_belief_engine  → user has a private health fear or wants to open the Belief Engine
  open_evidence       → user wants to open WHO/NIDDK Evidence Stories
  open_family_bridge  → user wants to open Family Bridge / generate a WhatsApp reply
  open_monitor        → user wants to open the Hybrid AI Monitor
  navigate_home       → user wants to go back to the home/landing page
  clear_link          → user wants to remove/clear the YouTube/video link ("clear link", "remove link", "delete link", "लिंक हटा दो")
  clear_video         → user wants to remove/delete the uploaded video ("can you remove the video from here", "remove video", "clear video", "delete video", "वीडियो हटा दो")
  clear_image         → user wants to remove/delete the uploaded screenshot/image ("remove screenshot", "clear image", "delete photo", "फोटो हटा दो")
  clear_text          → user wants to clear the entered text ("clear text", "remove text", "टेक्स्ट हटाओ")
  clear_all           → user wants to clear/reset all inputs and persistence ("clear all", "reset input", "सब हटा दो", "साफ़ करो")

CRITICAL ROUTING RULES:
1. If the user says "YouTube", "YT", "Shorts", "video link", or "link" to verify → ALWAYS choose "verify_youtube" (NEVER "verify_text").
2. Set "source" to "clipboard" if the user mentions clipboard, copied, paste, or link.
3. NEVER invent, guess, or put an example URL in "payload". If the user did not literally speak a full URL, set "payload" to "".
4. If the user is asking a QUESTION (e.g. "will mixing X and Y...", "is lemon water good?", "what does vitamin D do?", "why is claim 1 false?", "who won...", "what is..."), DO NOT trigger a command — respond with {"type":"answer", ...} and ANSWER THE QUESTION DIRECTLY!

━━ If it is a QUESTION, FACT-BASED QUERY, or FOLLOW-UP, respond with this JSON:
{"type":"answer","text":"<direct, accurate, helpful answer in 2-4 concise sentences>","lang":"<en|hi>"}

Guidelines for answers:
- Answer fact-based, food/ingredient combination, science, and general knowledge questions directly and clearly!
- Do NOT introduce yourself ("I am VeriWell's voice assistant...") unless the user specifically asks who you are or how you can help.
- For medical/health questions, give the evidence-based facts clearly and add a brief reminder to check with a doctor for personal medical decisions.
- If the user asks about the CURRENT VERIFICATION RESULTS ON SCREEN, answer using those claims.
- Keep answers warm, clear, and easy to understand when spoken aloud (2–4 sentences, plain text, no markdown).
- If the spoken language is Hindi or Hinglish, reply in Hindi and set lang to "hi".

Respond with ONLY valid JSON — no markdown fences, no extra text.`;

function buildContextualPrompt(
  transcript: string,
  appContext?: VoiceAppContext,
  history?: VoiceTurn[],
  preferredLang: 'en' | 'hi' = 'en'
): string {
  const sections: string[] = [BASE_SYSTEM_PROMPT];

  if (preferredLang === 'hi') {
    sections.push(
      `\nOUTPUT LANGUAGE REQUIREMENT: The app UI language is set to HINDI (हिन्दी). You MUST write your "answer" text in natural Devanagari Hindi (even if the user spoke English or the visible claims are in English — translate/explain them in Hindi) and set "lang" to "hi".`
    );
  }

  if (appContext) {
    const locationDesc =
      appContext.viewMode === 'landing'
        ? 'Landing Page'
        : appContext.activeTab === 'claim-lab'
        ? `Workspace → Claim Lab → "${appContext.claimLabMode}" tab`
        : `Workspace → "${appContext.activeTab}" section`;

    sections.push(`\nCURRENT APP LOCATION: ${locationDesc}`);

    if (appContext.currentAnalysis) {
      const { overallSummary, claims } = appContext.currentAnalysis;
      const claimsBlock = claims
        .map(
          (c, idx) =>
            `  Claim ${idx + 1}: "${c.text}" | Verdict: ${c.verdict} | Rationale: ${c.rationale} | Caveat: ${c.caveat} | Next step: ${c.nextStep}`
        )
        .join('\n');
      sections.push(
        `\nCURRENT VERIFICATION RESULTS ON SCREEN:\nSummary: ${overallSummary}\n${claimsBlock}`
      );
    }
  }

  if (history && history.length > 0) {
    const recent = history
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
      .join('\n');
    sections.push(`\nRECENT CONVERSATION:\n${recent}`);
  }

  sections.push(`\nUser said: "${transcript}"`);
  return sections.join('\n');
}

// ── Gemini model helpers ──────────────────────────────────────────────────────

let nanoModel: ReturnType<typeof getGenerativeModel> | null = null;

async function getNanoModel() {
  if (nanoModel) return nanoModel;
  try {
    nanoModel = getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE });
    return nanoModel;
  } catch {
    return null;
  }
}

async function callModel(
  model: ReturnType<typeof getGenerativeModel>,
  prompt: string
): Promise<VoiceIntentResult | null> {
  try {
    const result = await model.generateContent([{ text: prompt }]);
    const raw = result.response
      .text()
      .trim()
      .replace(/^```[a-z]*\n?/i, '')
      .replace(/\n?```$/i, '')
      .trim();

    const parsed = JSON.parse(raw);

    if (parsed.type === 'answer' && typeof parsed.text === 'string' && parsed.text.trim()) {
      return { type: 'answer', text: parsed.text.trim(), lang: parsed.lang ?? 'en' };
    }

    if (parsed.type === 'command' && typeof parsed.action === 'string') {
      return {
        type: 'command',
        cmd: {
          action: parsed.action as VoiceAction,
          source: parsed.source ?? 'spoken',
          payload: parsed.payload || undefined,
          lang: parsed.lang ?? 'en',
        },
      };
    }

    return null;
  } catch (err) {
    console.warn('[VoiceIntent] model call failed:', err);
    return null;
  }
}

async function callCloudModels(prompt: string): Promise<VoiceIntentResult | null> {
  try {
    await ensureAnonymousAuth();
  } catch {
    /* continue */
  }

  const candidateModels = Array.from(new Set([CLOUD_MODEL_NAME, 'gemini-3.5-flash']));
  for (const modelName of candidateModels) {
    try {
      const model = getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_IN_CLOUD,
        inCloudParams: {
          model: modelName,
          generationConfig: {
            maxOutputTokens: 450,
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        },
      });
      const res = await callModel(model, prompt);
      if (res) return res;
    } catch (err) {
      console.warn(`[VoiceIntent] cloud model ${modelName} failed:`, err);
    }
  }
  return null;
}

// ── Keyword fallback (only if both Nano and Cloud fail) ───────────────────────

function keywordFallback(
  transcript: string,
  appContext?: VoiceAppContext
): VoiceIntentResult {
  const t = transcript.toLowerCase();
  const isHindi =
    /[\u0900-\u097F]/.test(transcript) ||
    /\b(mujhe|mera|karna|chahiye|karo|yeh|hai|hain|kyu|kyon|kya)\b/.test(t);
  const lang: 'en' | 'hi' = isHindi ? 'hi' : 'en';
  const hasClipboard = /clipboard|copied|copy|paste|pasted|link|url/.test(t);

  if (
    appContext?.currentAnalysis &&
    /why|explain|tell me more|what did it say|claim|next step|rationale|summary|samjhao|kyu|kyon|batao/.test(t)
  ) {
    const first = appContext.currentAnalysis.claims[0];
    const summaryText = first
      ? `${appContext.currentAnalysis.overallSummary}. ${first.rationale} ${first.nextStep}`
      : appContext.currentAnalysis.overallSummary;
    return { type: 'answer', text: summaryText, lang };
  }

  const mapToCommand = (action: VoiceAction): VoiceIntentResult => ({
    type: 'command',
    cmd: { action, source: hasClipboard ? 'clipboard' : 'spoken', lang },
  });

  // Explicit clearing and removal commands (e.g. "can you remove the video from here", "clear link")
  if (/remove.*video|delete.*video|clear.*video|video.*hata|हटा.*वीडियो|वीडियो.*हटा/.test(t)) return mapToCommand('clear_video');
  if (/remove.*(image|screenshot|photo)|delete.*(image|screenshot|photo)|clear.*(image|screenshot|photo)|photo.*hata|फोटो.*हटा/.test(t)) return mapToCommand('clear_image');
  if (/remove.*(link|url|youtube|yt)|delete.*(link|url|youtube|yt)|clear.*(link|url|youtube|yt)|लिंक.*हटा/.test(t)) return mapToCommand('clear_link');
  if (/clear.*text|remove.*text|delete.*text|टेक्स्ट.*हटा/.test(t)) return mapToCommand('clear_text');
  if (/clear.*(all|input|persistence|everything)|reset.*(input|all|claim)|sab.*hata|saaf.*karo|सब.*साफ़|सब.*हटा/.test(t)) return mapToCommand('clear_all');

  if (/youtube|shorts|\byt\b|video link/.test(t)) return mapToCommand('verify_youtube');
  if (/local video|mp4|upload.*video|video.*file/.test(t)) return mapToCommand('verify_video');
  if (/image|screenshot|photo/.test(t)) return mapToCommand('verify_image');
  if (/open.*claim|verify.*forward|fact.?check/.test(t)) return mapToCommand('verify_text');
  if (/belief engine|private.*fear|fear|scared|worried|डर/.test(t)) return mapToCommand('open_belief_engine');
  if (/who|evidence|guideline|niddk/.test(t)) return mapToCommand('open_evidence');
  if (/family|whatsapp|reply|counter/.test(t)) return mapToCommand('open_family_bridge');
  if (/monitor|telemetry|log|latency/.test(t)) return mapToCommand('open_monitor');
  if (/home|landing|go back/.test(t)) return mapToCommand('navigate_home');

  const fallbackText =
    lang === 'hi'
      ? 'अभी नेटवर्क या AI सेवा उपलब्ध नहीं है। कृपया इंटरनेट जाँचें या फिर से पूछें।'
      : 'I could not reach the AI model right now. Please check your connection and try asking again.';
  return { type: 'answer', text: fallbackText, lang };
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function parseVoiceIntent(
  transcript: string,
  appContext?: VoiceAppContext,
  history?: VoiceTurn[],
  preferredLang: 'en' | 'hi' = 'en'
): Promise<VoiceIntentResult> {
  if (!transcript.trim()) {
    return {
      type: 'answer',
      text: preferredLang === 'hi' ? 'मुझे सुनाई नहीं दिया। कृपया फिर से बोलें।' : "I didn't catch that. Could you say it again?",
      lang: preferredLang,
    };
  }

  const prompt = buildContextualPrompt(transcript, appContext, history, preferredLang);

  const sanitizeResult = (res: VoiceIntentResult): VoiceIntentResult => {
    if (
      res.type === 'command' &&
      res.cmd.action === 'verify_youtube' &&
      res.cmd.payload &&
      !/https?:\/\/|youtube\.com|youtu\.be/i.test(transcript)
    ) {
      return { type: 'command', cmd: { ...res.cmd, payload: undefined } };
    }
    return res;
  };

  // 1. Try Gemini Nano (on-device, free, fast)
  const nano = await getNanoModel();
  if (nano) {
    const result = await callModel(nano, prompt);
    if (result) return sanitizeResult(result);
  }

  // 2. Try Cloud Gemini (uses GoogleAIBackend + gemini-3.5-flash-lite → gemini-3.5-flash)
  const cloudResult = await callCloudModels(prompt);
  if (cloudResult) return sanitizeResult(cloudResult);

  // 3. Offline keyword fallback
  return keywordFallback(transcript, appContext);
}

// ── Confirmation phrases for commands ─────────────────────────────────────────

export function getConfirmationPhrase(action: string, lang: 'en' | 'hi' = 'en'): string {
  if (lang === 'hi') {
    switch (action) {
      case 'verify_youtube':     return 'ठीक है, YouTube और Shorts सेक्शन खोलकर लिंक की जाँच करता हूँ।';
      case 'verify_video':       return 'ठीक है, वीडियो वेरीफाई करता हूँ।';
      case 'verify_image':       return 'ठीक है, इस इमेज की जाँच करता हूँ।';
      case 'verify_text':        return 'ठीक है, इस स्वास्थ्य दावे की जाँच करता हूँ।';
      case 'open_belief_engine': return 'प्राइवेट बिलीफ इंजन खोल रहा हूँ।';
      case 'open_evidence':      return 'WHO साक्ष्य दिखा रहा हूँ।';
      case 'open_family_bridge': return 'फैमिली ब्रिज खोल रहा हूँ।';
      default:                   return 'ठीक है।';
    }
  }
  switch (action) {
    case 'verify_youtube':     return 'Sure, opening the YouTube and Shorts section to verify your link.';
    case 'verify_video':       return 'Got it, opening the video upload tab for you.';
    case 'verify_image':       return 'Sure, let me open the image fact-checker.';
    case 'verify_text':        return "Sure, I'll check that health claim for you.";
    case 'open_belief_engine': return 'Opening your private health space. This stays on your device.';
    case 'open_evidence':      return 'Here are the WHO and NIDDK clinical guidelines.';
    case 'open_family_bridge': return 'Opening Family Bridge to help you craft a message.';
    case 'open_monitor':       return 'Opening the Hybrid AI monitor.';
    case 'navigate_home':      return 'Taking you back to the home page.';
    default:                   return 'On it.';
  }
}
