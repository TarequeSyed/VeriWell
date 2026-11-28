# CRITICAL — #BuildHybridAI 2026 Compliance Gate

Before implementing further product features, audit VeriWell against the official hackathon rules:

https://firebasehybridaihackathon.devpost.com/rules

Official technical documentation:
https://firebase.google.com/docs/ai-logic/hybrid

Official Firebase agent skills:
https://github.com/firebase/agent-skills

Treat the official rules as authoritative. Do not rely solely on existing repository documentation.

## Mandatory requirements

1. Use Firebase AI Logic with actual runtime inference calls.
2. For our Web/Chrome submission, integrate Gemini Nano 4 on-device through Firebase AI Logic, not solely through Chrome's standalone Prompt API.
3. Verify cloud and local inference independently on supported hardware.
4. Configure and validate Firebase App Check.
5. Ensure the application builds and functions consistently.
6. Ensure the public GitHub repository contains a valid, detectable open-source LICENSE file.
7. Document the technology, setup, architecture, limitations, and work completed during the competition.
8. Provide reproducible testing instructions and a working judge-accessible experience.
9. Ensure no production secrets, confidential patient data, or personally identifiable information are exposed.

## Required verification

Create `HACKATHON_COMPLIANCE.md` containing a table with:

- Official requirement
- Source URL
- Implementation file and relevant code
- Test or verification evidence
- Status: PASS / FAIL / BLOCKED / NOT TESTED
- Required corrective action

Do not mark requirements as PASS based only on code imports, documentation claims, simulated inference, or mocked responses.

Clearly distinguish between requirements verified through code inspection and requirements validated through actual runtime testing.

## Submission checklist

Verify the following separately:

- Public GitHub repository with detectable open-source license
- Firebase AI Logic used at runtime
- Working application and testing instructions
- English-language support
- Devpost project description and Firebase implementation explanation
- Public YouTube demonstration, maximum 3 minutes
- Summary of changes made during the competition
- No exposed secrets or PII

Prioritize fixes to mandatory requirements over new features.

Do not declare VeriWell hackathon-ready until all mandatory items are verified. Report blockers explicitly instead of hiding them behind fallbacks.

Maintain existing project functionality and avoid unrelated refactoring.