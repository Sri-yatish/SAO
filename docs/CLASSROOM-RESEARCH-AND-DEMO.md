# Five classroom stages — evidence package

## Reference inspection

The final execution prompt, blackboard photograph, earlier four Nexus references, current code/test reports, classroom checklist and preserved design evidence were reviewed. `Downloads/AI_Product_Design.pdf` is available and has 203 pages; the exact `(2)` filename was not found. Text was extracted and the RAG and GenAI-evaluation sections, particularly pages 191–202, were inspected. Do not describe the document as an unseen 202-slide file. The supplied preferred dashboard images and existing original source are visual references, not proof of live APIs.

## Stage 1: consent, interviews and evidence

Primary roles: student submitting/tracking a request and officer triaging/responding. Secondary stakeholders: coordinator, faculty reviewer, service administrator. These are proposed roles, not interviewed participant counts.

Consent script: “We are evaluating a student academic prototype. Participation is optional. Please use fictional examples and do not share passwords, medical records or private cases. May we record anonymized written notes about your task and feedback? You may stop at any time.” Obtain separate permission for recordings; the portal does not silently record interviews.

Questions: What service problem did you last encounter? How did you find the office? What happened next? Where did you wait or repeat information? What details does an officer need? Which existing system should this link to? Try finding Library and submitting a fictional concern without coaching. Can you find a reply? What confused you? What would prevent you from using it?

Evidence-entry template:

| Participant code | Role | Consent/date | Task | Observation/actual quote | Completed/assisted/blocked | Source/evidence | Interpretation | Next change |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pending human input | | | | | | | | |

Assumption personas: (A) new student unsure of responsible offices; (B) officer balancing a service queue. Validate motivations, devices and constraints in interviews. Do not invent names, demographic claims or quotes. Proposed problem statement: students may struggle to locate the responsible service and follow case progress. This is a hypothesis until supported by evidence.

Prioritization template: problem / evidence code / frequency actually observed / impact / proposed solution / confidence / implementation cost / validation result. Leave frequency and findings blank until measured. User stories: student finds a desk, submits a request and sees a saved reply; scoped officer assigns and resolves a permitted case; owner enables appropriate services and staff. Do not turn assumptions into findings.

## Stage 2: journeys, wireframes and usability

```mermaid
flowchart LR
 A[Public home] --> B[Search or service directory]
 B --> C[Service guidance]
 C --> D[Own supported sign-in]
 D --> E[Automatic student demo access]
 E --> F[Synthetic request form]
 F --> G[Saved request ID]
 G --> H[My Requests and timeline]
 H --> I[Officer reply and resolution]
 I --> J[Confirm or reopen]
```

Staff: authorized sign-in → permitted queue → request → assignment → student-visible response or private note → valid status update. Owner: People & Access → authorize officer/service scope → Service Configuration → intake/eligibility/appointments → Audit & Backup.

Low-fidelity dashboard sketch: top institutional masthead and search; left role-aware menu; main welcome/quick-actions/request counts/service grid/recent records; right events/notices/help. Request sketch: service → subject/location → description → optional validated attachment → save → ID and tracking. Staff sketch: queue → record → public conversation, separate private note and assignment/status controls.

The working existing UI is the high-fidelity prototype. Do not create a second mockup that disconnects working forms. Screen inventory: Home; supported sign-in handoff; Services; each of 15 service details; request form/list/detail; staff queue/detail; announcements; events; prototype appointments; notifications; insights; profile; Help/FAQ/voice; owner access/configuration/audit/feedback. Campus academic guidance remains signposting rather than an institute academic-record system.

Design rationale: exact provided logo, institutional green/white/gold, unchanged shared visual tokens, familiar service cards and clear responsible-desk boundaries. Student Affairs is a discovery umbrella, not a claim that independent offices report administratively to it. Existing images remain illustrative concepts, not verified event photography.

Usability tasks: find a service; submit a synthetic case; find its ID/status; locate a reply; confirm/reopen; ask a guide question; review a dictated question before submission. Staff tasks: assign, public reply, private note, resolve; attempt an out-of-scope case and expect denial. Record actual completion/assistance/time/errors, not invented percentages.

Accessibility review: form labels, keyboard-visible focus, native button controls, status announcements, explicit voice consent, typed fallback, no automatic audio playback, reduced-motion CSS and responsive navigation. Automated and representative checks do not establish formal WCAG conformance. Review screen-reader order, contrast and zoom with real participants.

## Stage 3: integration and database evidence

Use `backend/db/schema.ts`, immutable migrations and the ERD/API map in FINAL-DELIVERY-2026-11-20.md. Demonstrate the same saved request after refresh, its officer message, history and protected file metadata. Run isolated restore/migration tests; never inspect real private data for classroom screenshots. Original PostgreSQL and hosted D1 are separate deployments and must be labelled accurately.

## Stage 4: API, retrieval and speech demonstration

Browser Network → Fetch/XHR → submit fictional Library request → show POST `/api/requests` returning 201 and its ID → reload → show GET returning the same ID → officer update → student refresh. Redact cookies, authorization headers and personal account details.

Ask “How do I report a hostel maintenance concern?” → guide answer → GUIDE-HOSTEL → relevant request link. Ask an unsupported policy question and explain the no-fabrication boundary. Enter your own SA ID to demonstrate the authorized status tool; a different student's ID must fail. Do not claim that guide mode is a live remote-model result.

Voice: read consent → dictate only synthetic speech → review transcript → submit → text answer → optional read-aloud. Browser availability and permission vary. Sarvam controls remain explicitly unavailable without its enabled server credential. Provider mocks prove contract handling, not actual speech quality.

Professor's evaluation method: define case, expected source, actual output and failure category; use code-based checks where appropriate; require human labels for subjective correctness and voice quality. The existing 20-case harness is a regression set. Real model output review, calibrated human evaluation and any LLM-as-judge study are pending live provider access; no such scores are invented.

## Stage 5: validation and two-minute story

Story bank templates: hostel maintenance concern, library enquiry, transport-information enquiry and lost-property report. All are fictional demonstration scenarios until linked to genuine anonymized research evidence. Record the case ID and observed outcome for each trial.

Two-minute script: 0:00–0:20 state the hypothesized problem and any actual research evidence; 0:20–0:45 student finds Library and saves a fictional request; 0:45–1:10 authorized officer replies and resolves the same record; 1:10–1:30 student refreshes, tracks and confirms; 1:30–1:45 show a sourced guide answer/API operation; 1:45–2:00 explain architecture, test evidence and unconnected provider/official-system boundaries. Record/share a video only after participant consent and authorization for its destination; no social-media post was made automatically.

Feedback capture is implemented under Help & FAQ. The owner reviews submitted observations under Audit & Backup. Participant interviews, real separate-device sign-in and microphone-quality observations remain human tasks; templates and automated tests are not substitutes.
