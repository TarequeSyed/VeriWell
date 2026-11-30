# 🌿 VeriWell (स्वास्थ्य-सत्य)

> **Clinical Truth. On-Device Privacy.**  
> The first dual-domain hybrid health verification platform pairing **Chrome Built-in Gemini Nano** with **Firebase AI Logic (Gemini 3.5 Flash-Lite)**.  
> *Viral claims are audited against verified WHO guidelines in the cloud — while personal patient fears never leave your device.*

---

[![#BuildHybridAI 2026 Grand Prize](https://img.shields.io/badge/Devpost-%23BuildHybridAI%202026-00865F?style=for-the-badge&logo=google&logoColor=white)](https://devpost.com)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase-AI%20Logic%20Hybrid%20SDK-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Gemini Nano On-Device](https://img.shields.io/badge/Gemini%20Nano-Chrome%20Built--in%20Prompt%20API-10B981?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/ai/built-in)
[![Zero-Knowledge Privacy](https://img.shields.io/badge/Privacy-0KB%20Cloud%20Egress-0284C7?style=for-the-badge&logo=shield&logoColor=white)](#-dual-domain-privacy-boundary)
[![Bilingual](https://img.shields.io/badge/Language-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-8B5CF6?style=for-the-badge)](#-bilingual-clinical-localization-english--hindi)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg?style=for-the-badge)](https://opensource.org/licenses/Apache-2.0)

---

## 📑 Table of Contents
1. [The Clinical Problem: Why Misinformation Kills](#-the-clinical-problem-why-misinformation-kills)
2. [The VeriWell Solution](#-the-veriwell-solution)
3. [Dual-Domain Privacy Architecture](#-dual-domain-privacy-architecture)
4. [Platform Modules & Feature Tour](#-platform-modules--feature-tour)
   - [1. Public Claim Lab (Multimodal — Text, Image, Video, YouTube)](#1-public-claim-lab-multimodal--text-image-video-youtube)
   - [2. Private Belief Engine (100% On-Device Gemini Nano)](#2-private-belief-engine-100-on-device-gemini-nano)
   - [3. Family Bridge & Doctor Visit Checklist](#3-family-bridge--doctor-visit-checklist)
   - [4. Verified Evidence Stories & Local TTS](#4-verified-evidence-stories--local-tts)
   - [5. Hybrid Monitor & 1-Click Offline Simulator](#5-hybrid-monitor--1-click-offline-simulator)
5. [What's New](#-whats-new)
6. [Evaluation Guide for Hackathon Judges](#-evaluation-guide-for-hackathon-judges)
7. [Tech Stack Matrix](#-tech-stack-matrix)
8. [Repository Structure](#-repository-structure)
9. [Quickstart & Setup](#-quickstart--setup)
10. [Enabling Gemini Nano in Chrome](#-enabling-gemini-nano-in-chrome)
11. [Evidence Grounding & Citations](#-evidence-grounding--citations)
12. [License](#-license)

---

## 🩺 The Clinical Problem: Why Misinformation Kills

Health misinformation on social media and encrypted chat groups (e.g., WhatsApp, Telegram) follows predictable, dangerous patterns:

- **Viral Deceptions**: *"Boiling okra water cures diabetes in 7 days and replaces prescription pills"* or *"Himalayan pink salt eliminates hypertension without medications"*.
- **The Human Cost**: Elderly and vulnerable patients secretly stop taking doctor-prescribed insulin, metformin, or antihypertensives, triggering silent diabetic ketoacidosis, chronic kidney failure, and cardiovascular stroke.
- **The Psychology of Shame**: When family members aggressively say *"You're wrong, that's fake news"*, elders feel humiliated, alienated, and double down on unverified cures.
- **The Privacy Dilemma**: Patients hesitate to discuss their intimate fears (*"Will these pills destroy my kidneys and put me on dialysis?"*) with busy doctors or third-party cloud apps, fearing their deeply personal medical vulnerabilities will be tracked, logged, or monetized.

---

## 💡 The VeriWell Solution

**VeriWell** is built on a simple clinical premise: **Evidence over misinformation. Empathy over fear.**

Instead of forcing a single AI model to handle both public debunking and private patient reflection, VeriWell implements a **Dual-Domain Hybrid AI Architecture**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        VERIWELL HYBRID ROUTER                          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
           ┌────────────────────────┴────────────────────────┐
           ▼                                                 ▼
┌─────────────────────────────────────┐   ┌─────────────────────────────────────┐
│      PUBLIC CLOUD DOMAIN            │   │      PRIVATE ON-DEVICE DOMAIN       │
│  Model: Gemini 3.5 Flash-Lite       │   │  Model: Gemini Nano (On-Device)     │
│  SDK: Firebase AI Logic             │   │  SDK: Firebase AI Logic             │
│  Mode: ONLY_IN_CLOUD                │   │  Mode: ONLY_ON_DEVICE               │
├─────────────────────────────────────┤   ├─────────────────────────────────────┤
│ • Viral claim parsing & OCR vision  │   │ • Patient fears & hesitation        │
│ • Multimodal WhatsApp screenshot    │   │ • Side-effect anxiety exploration   │
│ • Grounding against WHO/NIDDK       │   │ • Empathetic non-judgmental reply   │
│ • Hallucination citation audit      │   │ • Socratic teach-back scoring       │
│ • Public WhatsApp counter-forwards  │   │ • Zero-knowledge (0 KB network out) │
│ • 100% cloud knowledge base         │   │ • 100% offline & local memory       │
└─────────────────────────────────────┘   └─────────────────────────────────────┘
```

---

## 🔒 Dual-Domain Privacy Boundary

```mermaid
flowchart TD
    classDef cloud fill:#E0F2FE,stroke:#0369A1,stroke-width:2px,color:#0C4A6E;
    classDef device fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B;
    classDef router fill:#F8FAFC,stroke:#0F172A,stroke-width:2px,color:#020617;

    User([👤 User / Patient / Evaluator]) --> Router{VeriWell Hybrid Router}

    subgraph CLOUD_DOMAIN["☁️ Public Cloud Domain (Firebase AI Logic)"]
        direction TB
        CloudInput["Public Social Media Health Tip or Screenshot"]
        GeminiFlash["Gemini 3.5 Flash-Lite<br/>(Firebase AI Logic SDK)"]
        CorpusDB[("Verified Medical Corpus<br/>WHO & NIDDK Guidelines")]
        CloudVerdict["Structured Verdict & Safety Warning<br/>(Citations Audited)"]
        
        CloudInput --> GeminiFlash
        CorpusDB <--> GeminiFlash
        GeminiFlash --> CloudVerdict
    end

    subgraph DEVICE_DOMAIN["🛡️ Private On-Device Domain (Zero Network Egress)"]
        direction TB
        PrivateInput["Intimate Patient Hesitations, Fears & Doubts"]
        GeminiNano["Firebase AI Logic (ONLY_ON_DEVICE)<br/>Gemini Nano On-Device Engine"]
        EmpathyReflection["Empathetic Reflection & Validation<br/>(0 KB Egress Sanctuary)"]
        TeachBack["Socratic Teach-Back Loop<br/>(Patient Comprehension Score)"]
        
        PrivateInput --> GeminiNano
        GeminiNano --> EmpathyReflection
        EmpathyReflection --> TeachBack
    end

    Router -- "Public Text / Screenshot" --> CloudInput
    Router -- "Personal Feelings / Doubts" --> PrivateInput

    class CloudInput,GeminiFlash,CorpusDB,CloudVerdict cloud;
    class PrivateInput,GeminiNano,EmpathyReflection,TeachBack device;
    class Router router;
```

---

## 🚀 Platform Modules & Feature Tour

### 1. Public Claim Lab (Multimodal — Text, Image, Video, YouTube)

The Claim Lab is VeriWell's primary analysis surface. It accepts four distinct input modes, all powered by **Firebase AI Logic (Gemini 3.5 Flash-Lite)** in `ONLY_IN_CLOUD` mode.

#### Text & Image OCR
- **Paste or type** any viral health forward, WhatsApp message, or social media caption.
- **Upload a screenshot** (`PNG`, `JPG`, `WEBP`) — Gemini's vision OCR transcribes the text and decomposes it into individual, testable atomic claims.
- **Sanitization Consent Gate**: Explicit consent is required before any content is sent to the cloud.

#### Video Fact-Checking (MP4 / WebM / MOV)
- **Upload local video files** up to 60 MB (`.mp4`, `.webm`, `.mov`).
- **In-browser FFmpeg compression**: Before sending to Gemini, the video is automatically compressed entirely in the browser using `@ffmpeg/ffmpeg` (single-thread WASM — no COOP/COEP headers needed, preserves Google Sign-In popups):
  - 1 fps frame extraction
  - Max 480p resolution
  - 16 kHz mono 32 kbps AAC audio
  - Hard cap at 90 seconds
  - Files under 12 MB are passed through without recompression
- A **live progress bar** shows compression status; a **compressed size badge** shows the before/after savings.
- The compressed video is sent as inline base64 to Gemini for full multimodal analysis.

#### YouTube & Shorts Fact-Checking
- **Paste any YouTube or YouTube Shorts URL** (formats: `watch?v=`, `/shorts/`, `youtu.be/`, `/embed/`).
- **1-minute cap enforced**: The duration is checked client-side via the YouTube IFrame API (no API key needed). URLs longer than 60 seconds display a rose-colored warning badge and the verify button is disabled.
- **Embedded preview**: An inline YouTube embed lets you watch the clip before submitting.
- The URL is passed natively to Gemini as `fileData.fileUri` — **no video download occurs**. Gemini streams the YouTube content directly (currently free in preview).
- Gemini is instructed to analyze only the first 60 seconds (`00:00–01:00`) regardless of total length.

#### Multilingual Analysis
- All four input modes generate verdicts in **English, Hindi, and Hinglish** — Gemini detects the language of the content and responds accordingly.
- The model fallback chain is `gemini-3.5-flash-lite` → `gemini-3.5-flash` to maximise availability.

#### Verdict Output
- **Audited Verdict Badges**: Each atomic claim is evaluated as `supported`, `contradicted`, `misleading`, or `insufficient_evidence`.
- **Hallucination Guardrails**: Claims are grounded strictly against WHO and NIDDK guidelines.
- **Per-Claim TTS**: Each claim card has a **Listen to Explanation** button that reads the claim, rationale, caveat, and next-step aloud using an upgraded neural voice in `en-US` or `hi-IN`.

### 2. Private Belief Engine (100% On-Device Gemini Nano via Firebase AI Logic)
- **Zero-Knowledge Privacy Sanctum**: Everything entered here is processed 100% locally on-device using Firebase AI Logic's `InferenceMode.ONLY_ON_DEVICE` mode. **0 KB is transmitted over the network.**
- **Empathetic Emotional Validation**: Identifies the root hesitation (`side_effects`, `cost`, `trust`, `access`, `misunderstanding`) and validates the patient's emotional feeling without endorsing medical inaccuracies.
- **Socratic Teach-Back**: Generates a gentle reflection question assessing patient understanding rather than quizzing them aggressively.
- **Instant Local Fallback Engine**: If Chrome's experimental flags are pending or unconfigured, VeriWell's local heuristic engine steps in immediately without network calls, guaranteeing seamless resilience for evaluators.

### 3. Family Bridge & Doctor Visit Checklist
- **Turning Forwards into Care**: Converts viral forwards into constructive dialogue.
- **Custom Topic & Doubts Input**: Users can select WHO clinical presets or enter their own custom viral forwards and personal worries.
- **Interactive Prompt Chips**: Quick 1-click prompt chips:
  - *Fear of kidney damage from lifelong pills*
  - *Tired of swallowing daily medications*
  - *Heard natural herbs have zero side effects*
  - *Anxiety about lifelong drug dependency*
  - *High monthly prescription refill expenses*
- **Tone-Tuned WhatsApp Counter-Forwards**: Generates culturally respectful messages ready to copy in 3 distinct tones:
  - `Respectful Elder`: Honors the sender while sharing official medical guidelines.
  - `Casual Family`: Friendly, easy-to-read peer tone.
  - `Gentle Warning`: Highlights the acute risks of abruptly stopping medication.
- **3-Point Clinician Discussion Card**: Dynamically generates tailored questions for the patient to take to their next doctor visit, empowering them to ask informed questions without feeling rushed.

### 4. Verified Evidence Stories & Local TTS
- **Curated Clinical Truth**: Direct summaries from the World Health Organization (WHO) and National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK).
- **Dual-Language On-Device TTS**: Uses `window.speechSynthesis` with intelligent Hindi voice discovery (`hi-IN`, Google हिन्दी, Kalpana, Hemant) and clear English natural voices. Zero cloud audio egress, zero audio API costs.
- **AI Plain-Language Breakdown**: Powered by `PREFER_ON_DEVICE` mode, decomposing clinical abstracts into 3 clear, reassuring bullet points.

### 5. Hybrid Monitor & 1-Click Offline Simulator
- **Live Telemetry Stream**: Real-time observability dashboard displaying every inference call, elapsed execution time (ms), and actual execution source (`ON_DEVICE` vs `IN_CLOUD`).
- **Hardware & Engine Inspector**: Visualizes Chrome Gemini Nano availability (`LanguageModel.availability()`), WebGPU readiness, and Firebase connection status.
- **1-Click Offline Mode Simulator**: Built specifically for hackathon evaluators to test on-device resilience without unplugging their router or turning off Wi-Fi.

---

## ✨ What's New & What Makes VeriWell Unique

### 1. Accessibility-First Voice Orb Assistant (Dashboard)
Designed for **elderly users and non-technical newcomers** who struggle with navigating web forms:
- **Floating Magenta/White Orb:** Rests half-hidden at the bottom-center of the workspace dashboard; click to rise, listen, think, and speak back.
- **Hands-Free End-to-End Verification:** Say *"I have a YouTube link in my clipboard, verify it"* → the orb opens Claim Lab's **YouTube / Shorts** tab, reads your live clipboard automatically (never hallucinating URLs), checks the 1-minute limit, triggers **Verify**, and **reads the clinical explanation aloud via TTS**.
- **Tab-Aware & Conversational Follow-Ups:** Tracks which section, tab, and Claim Lab sub-tab is open plus all currently visible claims on screen. Ask follow-ups (*"why is claim 1 misleading?"*, *"what should I ask my doctor?"*) or general fact-based questions (*"will mixing X and Y..."*) and get direct spoken answers.
- **Bilingual STT & TTS (`EN | हिं`):** Built-in `EN | हिं` mic toggle inside the orb (`en-IN` / `hi-IN` SpeechRecognition) + instant, synced Web Speech TTS with synchronous click-gesture unlocking for Chrome & Incognito.

### 2. True Offline Mode + Auto-Flushing Cloud Queue
When **Offline / On-Device Only** mode is enabled (or internet drops):
- **Text Forward Runs 100% Locally (`0 KB` Cloud Egress):** Uses Chrome's on-device **Gemini Nano (`ONLY_ON_DEVICE`)** with a dynamic local WHO/NIDDK analyzer fallback — evaluating any user-entered text claim dynamically (never hardcoded).
- **Belief Engine, Family Bridge, Decision Firewall & Evidence Stories:** Continue running 100% locally offline.
- **Multimodal Cloud Queue (`CloudQueueContext`):** Screenshot, Video, and YouTube Shorts submissions are still allowed, **queued locally** without touching the server, and **automatically flushed to Firebase Cloud AI** in FIFO order as soon as Online / Cloud mode is restored.
- **Live Status Visibility:** Clear tab badges (`Local` vs `Queue`), an Offline Mode banner, `ONLY_ON_DEVICE` vs `ONLY_IN_CLOUD` loading indicators, and a **Cloud Verification Queue** panel with **View Result** buttons.

### 3. Live Bilingual Auto-Translation (`EN` ↔ `हिन्दी`)
Toggling `EN` ↔ `हिन्दी` in the top navbar dynamically translates already-displayed Claim Lab verification cards (`overallSummary`, claim `text`, `rationale`, `caveat`, `nextStep`), switches Voice Orb responses to Devanagari Hindi, and switches TTS playback to `hi-IN`.

### 4. Video & YouTube Shorts Fake-News Detection
VeriWell detects health misinformation in **video content** — not just text and screenshots.

| Feature | Detail |
|---|---|
| **Local video upload** | `.mp4`, `.webm`, `.mov` up to 60 MB |
| **In-browser FFmpeg compression** | 1fps, 480p, 32kbps AAC — entirely in WASM, no server needed |
| **YouTube & Shorts** | Paste any YouTube URL; Gemini analyzes the video natively via `fileData.fileUri` |
| **1-minute cap** | Duration checked via IFrame API (no API key); videos >60s are hard-disabled |
| **Multilingual verdicts** | English, Hindi, and Hinglish — Gemini detects the content language automatically |
| **Model fallback chain** | `gemini-3.5-flash-lite` → `gemini-3.5-flash` for maximum reliability |

### 5. Per-Claim Text-to-Speech
Every individual claim card has a **Listen to Explanation** button:
- Narrates the claim text, rationale, caveat, and next-step in one continuous reading.
- **Upgraded voice scoring:** Neural/Natural/Online voices ranked first; Google/Apple named voices (Swara, Madhur, Aria, Jenny, Samantha) ranked second; legacy SAPI voices deprioritised, with a strict language-matched local OS voice watchdog for Incognito.
- Automatically switches between `en-US` and `hi-IN` based on the app language setting.
- Strips `[MM:SS]` timestamp markers from narration text for clean playback.

### 6. Authorized Judge Sign-In & Resource Protection
- Replaced open anonymous 1-click bypass with **Authorized Judge Sign-In** (`signInAsJudge` via Firebase Email/Password Auth, restricted strictly to the single email configured in `VITE_JUDGE_EMAIL` inside `.env.local`) alongside **Sign In with Google**.

### 7. Decision Firewall & Design System Overhaul
- **Decision Firewall (`decisionFirewall.ts`):** Rule-based pre/post-flight guardrails on AI-generated health claims.
- **Lato + Plum/Lime/Magenta Palette:** Redesigned split-hero landing page, left-sidebar dashboard, custom VeriWell SVG emblem, and Lucide React iconography (zero emojis).
- **Firebase App Check Fix:** Nested `model` and `generationConfig` inside `inCloudParams: {}` to prevent `@firebase/ai` from falling back to deprecated `gemini-2.5-flash-lite` (404), plus `ReCaptchaEnterpriseProvider` + debug token support.

---

## ⚡ Evaluation Guide for Hackathon Judges

### 1. Authorized Judge Sign-In
- On the homepage, click **"⚡ Judge Sign In"** and enter the designated judge email (`VITE_JUDGE_EMAIL`) and password configured in Firebase Authentication, or sign in with Google.

### 2. Verify Zero-Knowledge Network Egress (0 KB Proof)
1. Open Chrome DevTools (`F12` or `Ctrl + Shift + I`) and switch to the **Network** tab (`fetch` / `xhr` filter).
2. Navigate to the **Private Belief Engine** tab and enter an intimate health fear (e.g., *"I'm terrified that taking metformin every day will destroy my kidneys"*).
3. Click **"Explore Private Belief"** — **zero network requests are fired.**
4. Check the **Hybrid Monitor** tab to confirm: `requestedMode: ONLY_ON_DEVICE`, `actualSource: ON_DEVICE`, `egress: 0 KB`.

### 3. Test Offline Mode & Auto-Flushing Cloud Queue
1. Navigate to **Hybrid Monitor** and toggle **"Simulate Offline"** to **ON** (or use **On-Device Only** mode).
2. Go to **Claim Lab → Text Forward** and verify any custom health claim — it executes **locally on-device** (`ONLY_ON_DEVICE`, `0 KB` egress).
3. Switch to **YouTube / Shorts** or **Screenshot**, submit a claim — it enters the **Cloud Verification Queue** without hitting the server.
4. Click **"Switch to Cloud Mode"** — the queued items automatically flush to Firebase Cloud AI and display their results.

### 4. Test the Voice Orb Assistant
1. Copy a YouTube Shorts health link to your clipboard.
2. Click the **magenta Voice Orb** at the bottom-center of the dashboard.
3. Say *"I have a YouTube link in my clipboard, verify it"* — watch it switch tabs, paste your link, click Verify, and read the explanation aloud.
4. Ask a follow-up question (e.g., *"Why is that misleading?"*) or toggle `EN` ↔ `हिन्दी` in the top navbar to hear the translated Hindi explanation.

---

## 🌐 Bilingual Clinical Localization (English ↔ Hindi)

Health misinformation causes immense damage in South Asia and diaspora communities. VeriWell provides deep, culturally resonant bilingual support:

- **100% Devanagari Hindi AI Generation**: When switched to Hindi (`हिन्दी`), all cloud and on-device AI outputs (claim rationales, caveats, doctor questions, empathetic reflections) are produced strictly in authentic Hindi.
- **Bilingual Evidence Corpus**: All 5 WHO/NIDDK evidence cards contain developer-checked Hindi translations (`title_hi`, `organization_hi`, `paraphrase_hi`, `scope_hi`).
- **Dual-Voice Audio TTS**: Automatically routes to native Hindi speech engines (`hi-IN`) when Hindi is active and English voices (`en-US`) when English is active.

---

## 🛠️ Tech Stack Matrix

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | React 18 + TypeScript | Component tree & strict type-safety |
| **Build & Bundler** | Vite 5 | Sub-second HMR & optimized production bundling |
| **Styling & Design** | Tailwind CSS + Plum/Lime/Magenta Design Tokens | Clinical aesthetic, high-contrast typography, ambient mesh glow |
| **Typography** | Google Fonts (Lato) | Clean, accessible medical-grade humanist typeface |
| **Cloud AI** | Firebase AI Logic (`firebase/ai`) | `ONLY_IN_CLOUD` Gemini 3.5 Flash-Lite for viral claim deconstruction, OCR, video, YouTube & voice Q&A |
| **On-Device AI** | Firebase AI Logic (`InferenceMode.ONLY_ON_DEVICE`) | Gemini Nano + dynamic local WHO/NIDDK fallback for 0KB-egress patient reflection & offline text verification |
| **Voice Assistant** | Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) | Floating Voice Orb with bilingual (`en-IN` / `hi-IN`) STT, Gemini intent/Q&A routing, clipboard auto-paste & TTS |
| **Offline Queue** | React `CloudQueueContext` | Queues Image/Video/YouTube jobs locally when offline and auto-flushes when Cloud mode returns |
| **Video Compression** | `@ffmpeg/ffmpeg` (single-thread WASM) | In-browser video compression before Gemini upload — no COOP/COEP headers needed |
| **YouTube Integration** | YouTube IFrame API (no API key) | Client-side duration validation for Shorts/videos, 1-minute cap enforcement |
| **Backend & Telemetry**| Firebase App Check, Auth, Firestore | Google OAuth, `VITE_JUDGE_EMAIL` Judge Auth & non-blocking `evidence_traces` persistence |
| **App Check** | reCAPTCHA Enterprise + Debug Token | Protects Firebase AI Logic endpoints from abuse |
| **Speech Narration** | Web Speech API (`SpeechSynthesis`) | Per-claim TTS in English (`en-US`) and Hindi (`hi-IN`) with neural voice scoring |
| **Decision Firewall** | Custom rule engine (`decisionFirewall.ts`) | Pre/post-flight rule checks on all AI-generated health claims |
| **Validation Schemas** | Zod | Runtime inference schema validation & citation guardrails |
| **Icons** | Lucide React | High-contrast clinical and architectural iconography |

---

## 📁 Repository Structure

```
veriwell/
├── public/
│   └── favicon.svg                    # Vector bio-pulse clinical brand icon
├── src/
│   ├── components/
│   │   ├── VeriWellLogo.tsx           # SVG emblem: lime ECG wave + magenta dot on plum bg
│   │   ├── LandingPage.tsx            # Split hero, Intelligence Pillars, module grid, CTA
│   │   ├── ClaimLab.tsx               # 4-tab multimodal claim lab: text/image/video/YouTube
│   │   ├── BeliefEngine.tsx           # 100% on-device private empathetic educator
│   │   ├── FamilyBridge.tsx           # WhatsApp counter-forwards & clinician cards
│   │   ├── EvidenceStories.tsx        # WHO/NIDDK cards with local dual-language TTS
│   │   ├── HybridMonitor.tsx          # Real-time latency, routing & offline sim
│   │   ├── PrivacyBoundaryVisualizer.tsx # Animated dual-domain architecture diagram
│   │   ├── VoiceOrb.tsx               # Floating magenta/white dashboard voice assistant
│   │   ├── AuthModal.tsx              # Authorized Judge Sign-In & Google OAuth modal
│   │   └── ui/
│   │       └── bg-gredient.tsx        # Radial BgGradient ambient backdrop component
│   ├── contexts/
│   │   ├── VoiceCommandContext.tsx    # Voice command bus, tab-awareness & visible claims context
│   │   └── CloudQueueContext.tsx      # Offline multimodal queue + auto-flush on reconnect
│   ├── data/
│   │   ├── evidence.json              # Curated WHO & NIDDK evidence cards (EN + HI)
│   │   └── evaluationScenarios.ts     # Decision firewall test dataset
│   ├── i18n/
│   │   └── translations.ts            # Complete English ↔ Hindi localization dictionary
│   ├── lib/
│   │   └── utils.ts                   # cn() helper (clsx + tailwind-merge)
│   ├── services/
│   │   ├── ai/
│   │   │   ├── router.ts              # Hybrid routing engine + video/YouTube cloud verifiers
│   │   │   ├── decisionFirewall.ts    # Rule-based pre/post-flight AI claim guardrails
│   │   │   └── familyBridge.ts        # Counter-message & doctor question generator
│   │   ├── evidence/
│   │   │   └── index.ts               # Evidence corpus lookup & citation auditor
│   │   ├── firebase/
│   │   │   ├── config.ts              # Resilient Firebase & App Check initializer
│   │   │   ├── auth.ts                # Anonymous & Google OAuth with demo fallback
│   │   │   └── firestore.ts           # Telemetry & verification event logging
│   │   ├── speech/
│   │   │   └── index.ts               # Instant Web Speech TTS with Chrome/Incognito unlock & Hindi scoring
│   │   ├── voice/
│   │   │   └── intentParser.ts        # Gemini command router + conversational Q&A + follow-up parser
│   │   └── video/
│   │       ├── compressor.ts          # Single-thread FFmpeg WASM in-browser compressor
│   │       └── youtube.ts             # YouTube URL parser + IFrame duration checker
│   ├── types/
│   │   └── index.ts                   # Zod schemas & TypeScript interfaces
│   ├── App.tsx                        # Root layout, left-sidebar dashboard & view manager
│   ├── index.css                      # Plum/lime/magenta tokens, typography, button utilities
│   └── main.tsx                       # React application bootstrap
├── firestore.rules                    # Declarative Firestore security rules
├── firebase.json                      # Firebase Hosting & CLI configuration
├── tailwind.config.js                 # Plum/lime/mint/magenta palette & font tokens
├── HACKATHON_COMPLIANCE.md            # Firebase AI Logic usage audit trail
├── CHANGELOG.md                       # Complete development history
├── PROGRESS.md                        # Milestone & action tracker
└── package.json
```

---

## 💻 Quickstart & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v20.x or higher)
- [npm](https://www.npmjs.com/) (v10.x or higher)
- [Google Chrome](https://www.google.com/chrome/) (v139+ recommended for built-in Gemini Nano)

### 1. Clone the Repository
```bash
git clone https://github.com/TarequeSyed/VeriWell.git
cd VeriWell
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy the template configuration file:
```bash
cp .env.example .env.local
```
Edit `.env.local` with your Firebase project keys:
```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_RECAPTCHA_ENTERPRISE_SITE_KEY=your_recaptcha_enterprise_site_key
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=your_appcheck_debug_token
VITE_FIREBASE_AI_CLOUD_MODEL=gemini-3.5-flash-lite
VITE_JUDGE_EMAIL=your_authorized_judge_email@example.com
```

> **Note**: Even if Firebase credentials are unset in `.env.local`, VeriWell includes built-in resilient clinical fallbacks and demo sessions so evaluators can inspect every feature without setup blockers.

### 4. Start Local Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in Google Chrome.

### 5. Build for Production
```bash
npm run build
```

---

## 🧠 Enabling Gemini Nano in Chrome

To enable hardware-accelerated, on-device Gemini Nano execution via Chrome's experimental Prompt API:

1. Open Google Chrome and enter in the address bar:
   ```text
   chrome://flags/#optimization-guide-on-device-model
   ```
   Set to: **`Enabled BypassPerfRequirement`** *(bypasses battery/GPU restrictions)*.

2. Navigate to:
   ```text
   chrome://flags/#prompt-api-for-gemini-nano
   ```
   Set to: **`Enabled`**.

3. Click **Relaunch** at the bottom of Chrome.

4. Check model download status:
   Navigate to `chrome://components`, locate **"Optimization Guide On Device Model"**, and click **"Check for update"** to ensure Gemini Nano weights (~1.7 GB) are cached locally.

> **Resilient Failsafe**: If your Chrome build does not yet have Gemini Nano downloaded, VeriWell automatically engages its local on-device heuristics engine. **It will never crash or present an error box.**

---

## 📚 Evidence Grounding & Citations

VeriWell bases all clinical verdicts on developer-audited international guidelines:

1. **World Health Organization (WHO)** — *Diabetes Mellitus Fact Sheet* (Published 2023-04-05): Clarifies remission vs. permanent cure, warning against unmonitored herbal replacements.
2. **World Health Organization (WHO)** — *Hypertension: The Silent Killer* (Published 2023-03-16): Emphasizes that high blood pressure rarely exhibits warning symptoms and requires continuous treatment.
3. **National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK)** — *Diabetic Kidney Disease Prevention* (Published 2022-11-01): Confirms that modern prescriptions protect renal vascular health, whereas unmanaged chronic hyperglycemia is the primary cause of dialysis.
4. **National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK)** — *Insulin & Diabetes Treatments* (Published 2023-08-14): Outlines why herbal waters cannot replace insulin and the dangers of diabetic ketoacidosis (DKA).
5. **World Health Organization (WHO)** — *Dietary Sodium Reduction in Cardiovascular Disease* (Published 2023-03-16): Demonstrates that sodium restriction must complement, rather than substitute, pharmacological care.

---

## 📄 License

VeriWell is open-source software licensed under the **Apache License 2.0**. See the [LICENSE](LICENSE) file for details.

```
Copyright 2026 VeriWell Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0
```

---

<div align="center">
  <sub>Built with care for health truth, human empathy, and absolute patient privacy. Submitted to the <b>#BuildHybridAI 2026 Hackathon</b>.</sub>
</div>
