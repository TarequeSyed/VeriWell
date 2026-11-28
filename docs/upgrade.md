# VeriWell — Belief Mirror & Decision Firewall Upgrade

You are working on the existing **VeriWell** project for Google's **#BuildHybridAI 2026** hackathon, hosted on Devpost.

Repository: https://github.com/TarequeSyed/VeriWell

## Objective

Evolve VeriWell from a conventional medical misinformation fact-checker into a **privacy-first, hybrid AI system that helps patients critically examine misleading health beliefs and make safer, informed healthcare decisions.**

Our new positioning:

**VeriWell — When someone you love trusts a viral video more than their doctor.**

The application must address the gap between verifying medical information and helping patients understand its implications for their healthcare decisions.

Do not rebuild the application or change its established branding unnecessarily.

## Step 1 — Understand the Existing Project

Before modifying anything:

1. Read `README.md`, `VeriWell_ANTIGRAVITY.md`, `IMPLEMENTATION_PLAN.md`, `PROGRESS.md`, and `CHANGELOG.md`.
2. Inspect the existing application architecture, components, AI services, Firebase integration, evidence corpus, schemas, and tests.
3. Identify which existing features can be extended or reused.
4. Review the official #BuildHybridAI requirements and relevant Firebase AI Logic documentation.
5. Create an implementation plan and proceed incrementally.

Preserve the existing Claim Lab, Belief Engine, Family Bridge, Evidence Stories, bilingual support, and Hybrid Monitor.

## Step 2 — Implement Belief Mirror (P0)

Extend the existing Belief Engine with a structured **Belief Mirror** experience.

When a patient expresses a belief or concern regarding medical advice, the application should:

- Identify the underlying concern.
- Separate factual statements from assumptions and anecdotal evidence.
- Identify the source of the patient's belief where explicitly provided.
- Highlight unanswered questions.
- Compare the belief with relevant, verified medical evidence.
- Encourage critical reflection without shaming, frightening, or pressuring the patient.

Example:

Patient: "My friend said diabetes tablets destroy kidneys, so I want to stop taking them."

Expected structured analysis:

- Underlying concern: Kidney damage.
- Evidence source: Friend's anecdote.
- Assumption: All diabetes medications damage kidneys.
- Evidence gap: Different medications have different kidney-related risks and precautions.
- Reflection question: "Would you feel more comfortable discussing the kidney-related effects of your specific medication with your doctor?"

**Important:** Never invent the patient's motivations, medical history, or beliefs. Treat uncertain interpretations as tentative.

The structured analysis must integrate naturally into the existing UI.

## Step 3 — Implement Decision Firewall (P0)

Create a safety-focused feature that identifies potentially harmful healthcare decisions influenced by misinformation.

Examples:

- Intending to stop prescribed medication.
- Replacing prescribed treatment with an unverified remedy.
- Delaying necessary medical consultation.
- Ignoring potentially serious symptoms.
- Changing medication dosage based on online advice.

When triggered, Decision Firewall should:

1. Identify the proposed action.
2. Explain the relevant safety concern using verified evidence.
3. Distinguish general information from patient-specific medical advice.
4. Avoid unsupported predictions or exaggerated risks.
5. Recommend an appropriate professional consultation.
6. Generate concise questions that the patient can discuss with their clinician.

Decision Firewall is **not** a medical decision-maker.

It must never independently recommend medication changes, diagnose conditions, or claim that a particular medical event will occur.

For emergency symptoms, display appropriate urgent-care guidance rather than continuing a normal educational conversation.

Implement deterministic safety checks for clearly high-risk scenarios, with AI assisting interpretation where appropriate.

## Step 4 — Connect the Complete User Journey (P0)

Create one coherent experience:

**Claim Lab → Belief Mirror → Decision Firewall → Teach-Back → Doctor Discussion Card**

A user should be able to:

1. Submit a suspicious medical claim.
2. View evidence-backed verification.
3. Explain why they believe or are concerned about the claim.
4. Explore assumptions using Belief Mirror.
5. Receive a contextual safety intervention when appropriate.
6. Answer a Teach-Back question.
7. Generate a useful doctor discussion card.

Reuse the current components and services where possible.

Avoid duplicate interfaces and unnecessary navigation complexity.

The flow should feel like a single product rather than several disconnected AI tools.

## Step 5 — Preserve and Correct Hybrid AI Integration (Critical)

The project must satisfy Google's official #BuildHybridAI requirements.

Use **Firebase AI Logic** for both supported on-device and cloud inference paths, with actual runtime execution.

Required routing principles:

- `ONLY_ON_DEVICE`: Sensitive patient reflection and Teach-Back.
- `ONLY_IN_CLOUD`: Public medical claim analysis and evidence synthesis.
- `PREFER_ON_DEVICE`: Appropriate non-sensitive tasks where supported.

Verify the currently supported Firebase SDK methods, model identifiers, capabilities, and inference mode APIs against official documentation before modifying the implementation.

Do not assume that Chrome's direct `LanguageModel` API alone satisfies the Firebase AI Logic hybrid inference requirement.

Critical safeguards:

- Never silently upload private patient reflections to cloud AI.
- Never automatically route sensitive tasks to the cloud when on-device inference is unavailable.
- Clearly distinguish actual AI inference from deterministic fallbacks.
- Never present canned responses as live model-generated verification.
- Never fabricate inference traces, benchmarks, privacy metrics, or successful API execution.
- Report model unavailability and inference failures honestly.
- Implement and verify Firebase App Check according to official requirements.

Update the Hybrid Monitor to accurately reflect the completed implementation.

## Step 6 — Strengthen Medical Evidence Reliability

Review the existing evidence corpus and citation validation.

Ensure that:

- Citation IDs correspond to authentic, accessible sources.
- Sources actually support the specific claims attributed to them.
- Contradictory, ambiguous, or unsupported claims are not automatically classified as false.
- Insufficient evidence produces an appropriate uncertainty verdict.
- Medical explanations distinguish established facts from uncertainty.
- The application does not make blanket claims about medication safety.

Fix the existing keyword-based fallback behaviour if it can generate unsupported medical verdicts.

Keep the initial medical scope focused on **diabetes and hypertension**.

Do not introduce unverified medical claims.

## Step 7 — Testing and Evaluation

Create a small, reproducible evaluation dataset containing approximately 10–15 diverse scenarios, including:

- Clearly false medical claims.
- Partially true but misleading claims.
- Genuine medication safety concerns.
- Patient misunderstandings.
- Explicit intentions to stop treatment.
- Unsupported or out-of-scope claims.
- Emergency warning scenarios.
- Ambiguous patient statements.
- English and Hindi interactions.
- Unsupported on-device hardware.
- Offline inference behaviour.
- Cloud API failures.

Test both feature functionality and medical-safety behaviour.

Record actual results, limitations, and failure cases.

Run existing build, TypeScript, and test checks after each meaningful implementation stage.

Do not claim clinical validation or measurable behaviour change from synthetic tests.

## Step 8 — Hackathon Presentation

Make the new workflow easy for judges to discover and evaluate.

The central demonstration should involve a patient who believes a viral claim that diabetes medication damages kidneys.

Demonstrate:

1. The viral claim being analysed.
2. Verified evidence being presented.
3. The patient expressing private concerns.
4. Belief Mirror identifying assumptions and evidence gaps.
5. Decision Firewall identifying a contemplated treatment change.
6. A respectful Teach-Back exchange.
7. A doctor discussion card being generated.
8. Actual Firebase hybrid inference traces.

The narrative should emphasize the real-world problem of patients trusting viral medical claims over qualified medical advice.

Avoid suggesting that VeriWell can guarantee prevention of strokes, deaths, or other medical outcomes.

## Step 9 — Documentation and Submission Readiness

Update:

- `README.md`
- `IMPLEMENTATION_PLAN.md`
- `PROGRESS.md`
- `CHANGELOG.md`
- Relevant architecture documentation

Document exactly which tasks use Firebase AI Logic on-device inference and which use cloud inference.

Verify compliance with the official Devpost rules, open-source licensing requirements, hardware restrictions, deployment accessibility, and submission deliverables.

Do not claim functionality that has not been implemented and tested.

## Implementation Guidelines

- Preserve the current visual identity and application architecture.
- Prioritize correctness and meaningful functionality over cosmetic enhancements.
- Keep the scope realistic for the December 1, 2026 submission deadline.
- Implement features in small, testable increments.
- Reuse existing components instead of duplicating them.
- Follow established TypeScript, React, and Firebase best practices.
- Avoid introducing paid services unless strictly necessary.
- Do not make unrelated changes.
- Use clear, descriptive commits for meaningful milestones.

## Execution Priority

**P0 — Mandatory**
1. Correct and verify Firebase hybrid inference compliance.
2. Fix misleading inference fallbacks and telemetry.
3. Implement Belief Mirror.
4. Implement Decision Firewall.
5. Connect the unified patient journey.
6. Validate medical-safety behaviour.

**P1 — If time permits**
1. Improve Claim Anatomy to explain misleading persuasion techniques.
2. Enhance the visual presentation of the unified workflow.
3. Improve the judge demonstration experience.

**P2 — Defer**
1. Family conversation simulator.
2. Additional medical conditions.
3. Advanced AI-generated videos.
4. Complex medical report personalization.

## Final Instruction

The objective is **not to add as many AI features as possible**.

The objective is to make VeriWell a cohesive, technically credible, emotionally compelling hybrid AI application that addresses a specific real-world problem.

Start by inspecting the current repository and preparing a concise implementation plan. Then proceed with the highest-priority changes, validate each stage, and maintain accurate documentation.

**Build upon what exists. Do not restart the project.**