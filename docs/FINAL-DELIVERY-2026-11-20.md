# IIM LUCKNOW STUDENT AFFAIRS PORTAL — implementation and handover

This extends the existing native Site; it does not rebuild the original React/FastAPI project. The canonical public URL is https://iiml-approved-campus-portal-anand.bs-ai-ba-off-1495.chatgpt.site. Its project is appgprj_6afefb0fa5488191b657faf8b66391fc. The different project ID quoted in the supplied prompt belongs to another Site, which was not modified.

## Feature completion matrix

| Feature | Implementation | Verification and limitation |
| --- | --- | --- |
| Green dashboard, logo, header/search, sidebar, banner, office cards | Preserved; 15 real enquiry categories | CSS and exact logo unchanged; browser desktop/narrow-layout screenshots and no-overflow checks |
| Independent student access | Existing self-service student enrolment retained | Automated new/pending/revoked-account tests; real separate-device sign-in still needs a human participant |
| Student-to-officer requests | Persistent create/list/detail, assignment, replies, statuses, close/reopen, private attachments | Same-record integration tests, scope/isolation tests, file-signature/size tests |
| Private staff notes | New persistent staff-only notes | Students cannot read or write them; unrelated scoped officers denied |
| Service ownership and eligibility | Owner-configured desk label and programme intake | Server checks on new requests and appointments; programmes are self-declared, not verified institute eligibility |
| Event calendar | Persistent synthetic public event publishing and upcoming feed | Authorized scoped officers only; explicit synthetic-public confirmation; no invented seeded campus events |
| Office appointments | Owner opt-in by service; student request, officer confirmation/reply/decline, cancellation | 30-minute prototype slots; version checks and atomic overlap denial; no official institute-calendar integration |
| Announcements | Persistent publishing, optional expiry/service and per-account read tracking | Scoped publication, expiry and read-isolation tests |
| FAQ retrieval | Reviewed application guide with IDs and service links | 20 deterministic evaluation cases; no fabricated institutional policies |
| Own-request status assistant tool | Authorized server lookup before any model call | Other students' IDs denied; no private request data sent to a model |
| Browser speech | Dictation, transcript review, read-aloud and stop/cleanup | Consent guard checked in browser; permission/error paths tested with fixtures; live microphone/transcription quality not tested |
| Gemini | Server-only adapter, opt-in, limited guide-only payload | Mocked contract/failure/quota tests; LIVE PROVIDER NOT CONNECTED |
| OpenAI | Responses adapter, store=false, explicit enablement | New local key passed a non-generating model/authentication check (HTTP 200); no hosted model inference tested; generation remains disabled |
| Sarvam STT/TTS | Server-only adapters, recording/review/send controls, formats, limits, cancellation | Mocked provider contracts; LIVE PROVIDER NOT CONNECTED |
| Research evidence collection | Consent-based task-feedback form and owner review | Real persistent observations; no fabricated interviews, participants or results |
| Original React/FastAPI/PostgreSQL project | Preserved separately | 14 frontend tests; backend rerun: 74 passed, 2 skipped; no original source rewritten |

## Accurate architecture

Hosted browser → JavaScript Worker APIs → D1 records and private R2 objects. Sites supplies account identity; the app enforces student ownership, officer service scope, owner actions and revocation. The original React/TypeScript + FastAPI + PostgreSQL application is a separate preserved project. The hosted Worker is not FastAPI, and D1 is not PostgreSQL.

### Database relationships

```mermaid
erDiagram
    portal_members ||--o{ portal_requests : owns_or_handles
    portal_requests ||--o{ portal_messages : conversation
    portal_requests ||--o{ portal_updates : history
    portal_requests ||--o{ portal_files : attachments
    portal_requests ||--o{ portal_staff_notes : internal_notes
    portal_requests ||--o{ portal_reads : read_versions
    portal_members ||--o{ portal_notices : publishes
    portal_notices ||--o{ portal_notice_reads : read_state
    portal_members ||--o{ portal_events : publishes
    portal_members ||--o{ portal_appointments : requests_or_handles
    portal_members ||--o{ portal_feedback : consents_to
    portal_members ||--o{ portal_audit : acts
```

`portal_service_config` stores versioned intake flags, guide text, responsible-desk labels, programme labels and appointment opt-in. `portal_assistant_usage` stores daily count keys only, not questions, recordings or answers. The complete authoritative field/key definitions are in `backend/db/schema.ts`; immutable migrations are in `backend/drizzle/`.

### Additive migration and rollback

Checkpoint `checkpoint/pre-faq-voice-20261119` preserves commit 61f947da2cd80a5e6c03f31ab70c7426b52f7395, hosted version 6. Migrations 0003–0006 add tables/columns with backward-compatible defaults. Existing migrations 0000–0002 remain unchanged. No database reset, destructive schema change or import of old local PostgreSQL records is performed. Automated migration tests compare pre-existing request/member rows before and after the additive migrations.

If a candidate fails, retain/redeploy the last working saved Site version. Do not delete D1/R2 or reverse migrations by dropping tables. Keep the new rows and reconcile feature support when rolling code back; old code may not display newly introduced features. Never force-push or reset the original repository.

## API map

| Access | Operations |
| --- | --- |
| Public information | GET `/api/health`, `/api/services`, `/api/events` |
| Signed-in enabled member | GET `/api/session`, `/api/requests`, `/api/requests/:id`, `/api/summary`, `/api/notifications`, `/api/notices`, `/api/appointments`; POST requests/messages/files/read state/feedback/assistant; PATCH allowed profile fields |
| Authorized officer scope | PATCH request assignment/status; POST private notes, notices and synthetic events; PATCH permitted appointments |
| Owner only | People & Access, service intake/ownership/eligibility, audit, feedback review and records backup |
| Optional providers | GET `/api/assistant/status`; POST `/api/assistant`, `/api/voice/stt`, `/api/voice/tts`; authentication, consent, limits and explicit server enablement required |

STT accepts validated WAV/WebM/Ogg/MP4 of at most 2 MB. Browser recording stops at 20 seconds; Sarvam synchronous service has its own duration/format limits. TTS accepts at most 1,500 characters. Audio is processed transiently and is not stored in D1/R2. Provider responses/timeouts are bounded and errors do not expose keys/provider diagnostics.

## AI retrieval, privacy and evaluation

The retriever ranks reviewed local application-guide passages using query terms and relevance thresholds. English/Hindi service keywords map to the same source IDs. The answer displays source links. Unmatched questions abstain and offer Student Support. This is lightweight lexical retrieval, not an embeddings/vector database.

Optional Gemini/OpenAI generation paraphrases the selected public guide passages only. The raw question, account ID, profile, request text, attachments, staff notes and recordings are not passed to these language models. A request-ID question uses the authorized database tool and never a remote model. Generated text is escaped and labelled; human checking remains necessary.

Daily application caps: five model attempts per account, twenty across the Site; separate five/twenty caps for Sarvam voice, in UTC. These are safeguards, not guarantees of free provider service. No billing was enabled and no paid model generation was requested. The OpenAI key exists only at the user-confirmed ignored `.env.local` path; it is absent from the bundle and repository. Workspace credit eligibility could not be checked because that operation requires a workspace owner. The non-generating authentication check is not proof of a live AI answer.

Run `node scripts/evaluate-assistant.mjs`. `evals/cases.json` includes navigation, wrong-department, privacy, unsupported-policy, language, abstention and injection cases. The recorded 20/20 result is deterministic guide-mode evaluation, not a live Gemini/OpenAI or LLM-as-judge score. Contract tests use explicitly synthetic mocked provider replies. Real voice transcription quality and human-labelled model evaluation remain unrun.

Official implementation references: [Gemini API and pricing](https://aistudio.google.com/docs/pricing), [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create), [Sarvam STT](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Sarvam TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert), [browser speech](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

## Connection steps — no keys in chat

1. Open the existing Site and use Help & FAQ. Guide answers and supported browser voice need no provider key. Select voice consent, dictate, review the text, then ask; Read Answer is a separate action. Typing remains available if speech fails.
2. OpenAI: the secure key creation is complete locally and authentication was checked. Credit eligibility and hosted server-secret configuration remain outstanding. Continue through OpenAI Developers' secure connection flow; do not copy the key into chat or source. Keep `OPENAI_ENABLED` unset/false until usage authorization is clear.
3. Gemini: create a key in your eligible Google AI Studio free-tier project without enabling paid billing. Configure it through the Site's secure server-runtime setup as secret `GEMINI_API_KEY`, with explicit `GEMINI_ENABLED=true`. Provider availability and free quotas must be tested, not assumed.
4. Sarvam: obtain an authorized key/available credits from Sarvam; configure server-only secret `SARVAM_API_KEY` and explicit `SARVAM_ENABLED=true`. Trials/credits are account-dependent, not permanent free hosting or speech. No Sarvam account/key was available in connected tools.
5. `AI_PROVIDER=gemini` or `openai` chooses an enabled provider; otherwise the first enabled provider is selected. OpenAI model override is `OPENAI_MODEL`; default `gpt-4.1-mini`. These settings are runtime variables, not frontend variables.
6. Publish the same saved Site with the approved runtime revision. Test a synthetic FAQ question and each speech operation. Verify the provider-labelled result; a guide fallback or unavailable state is not a successful live provider test. Visitors opt in before external processing.

Do not create another application, change audiences, send real records to providers, purchase credits or enable paid billing as a workaround.

## Verification actually performed

- Hosted code: `npm test` (51 passed), `npm run build`, `npm run validate`.
- Retrieval: `node scripts/evaluate-assistant.mjs` (20/20 guide cases; zero provider calls).
- Original frontend: `npm --prefix frontend test` (14 passed).
- Original backend: `node scripts/python.mjs -m pytest backend/tests -q --basetemp <new writable test directory> --tb=short` (74 passed, 2 skipped). An initial default-temp run had permission setup errors; rerunning in an isolated writable directory resolved the setup errors without altering app code. Two warnings remain (upstream TestClient deprecation and restricted pytest cache).
- Original optional PostgreSQL checks were skipped in this rerun; this is not a new live PostgreSQL certification.
- Browser preview: FAQ answer and correct source; mobile menu → IT service; global search → Library; explicit voice-consent guard; no recorded console errors in the checked flow; no broken loaded dashboard images. Browser viewport overrides reported actual CSS widths rather than matching the requested sizes exactly; the observed narrow dashboard had width=scrollWidth=521. Screenshots document actual observed rendering, not a claim of an exact physical 390px device.
- Provider smoke: local OpenAI GET model/auth check 200, no inference or billing change. Gemini/Sarvam live tests and real microphone quality tests were not run.
- Final deployed HTTP checks and source/deployment identifiers are recorded separately after publication. HTTP success is not a claim of a genuine second human account signing in.

## Backup, restore and source handover

Owner Audit & Backup exports the supported D1 tables. It contains private account information and private staff notes; keep it off GitHub. The JSON export does not contain R2 object bytes. Download protected attachments separately, retain their metadata mapping, and use storage-owner tools for a complete object backup. Do not call a records-only export a complete disaster-recovery package.

The automated restore test imports the records into a fresh isolated schema and checks references. It does not overwrite the live database. A production restore requires reviewing the target, preserving its current backup and explicit approval before replacing live records. Never seed over an existing database.

Sites source is maintained in the Site's own source repository; this update does not force-push or overwrite the original private GitHub repository. For a GitHub handover, copy only sanitized native source into a separate review branch/folder, omit `.env.local`, `.sites-runtime`, `.git`, local databases, credentials and `node_modules`, run the documented tests, and review a non-force push. The original backend remains separately runnable from its existing project.

## Remaining boundaries

Actual human interviews, official institutional approvals/contacts/policies, provider account credentials/credits and live multi-device identity verification require real participants or authorized external access. They are not manufactured here. The full revision/approval campus-content CMS from the original local app is not ported; hosted service configuration and scoped event/notice publishing provide the implemented content controls. Campus map routing, real bank/postal transactions, real placements, library transactions and official booking integrations remain deliberately unavailable. Formal WCAG, load testing, production disaster recovery and a full device/browser matrix are not certified by these tests.
