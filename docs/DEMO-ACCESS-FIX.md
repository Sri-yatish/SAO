# Self-service student demonstration access — 19 November 2026

## Diagnosis and target

The user-facing URL iiml-approved-campus-portal-anand.bs-ai-ba-off-1495.chatgpt.site belongs to project appgprj_6afefb0fa5488191b657faf8b66391fc. The alternate project ID in the request belongs to iim-lucknow-student-affairs-desk.bs-ai-ba-off-1495.chatgpt.site. Both were checked; only the stated user-facing website is changed. Its Site policy is already public. No workspace membership gate needs to be relaxed.

The actual block was application-level: member() inserted non-owner students with approved=0; the API and UI then required owner approval. The fix preserves authentication and makes self-service registration student-only. The configured owner match and owner-only provisioning remain protected.

## Minimal change

First-time trusted Sites identities receive enabled STUDENT permissions. Untouched legacy pending students (role=student, approved=0, version=0, no owner approval/revocation audit) are enabled once on their next authenticated visit. Versioned owner restrictions and revocation audits prevent automatic re-enrolment. Staff accounts are never automatically enabled or created by public registration. No database migration or bulk update is necessary. No accounts, records, uploaded objects, histories or tables are deleted.

Only onboarding/access instructions are corrected in the UI; dashboard layout, styling, logo, navigation and service images remain unchanged. Checkpoint: checkpoint/pre-student-demo-access-20261119 at 613f03aefe6db4e739c6ef8c51fe696e4db2b866. Rollback can restore this source policy without deleting data; reintroducing approval would require reviewing already enrolled student accounts rather than silently revoking them.

## Sharing instructions

1. Share the existing public HTTPS URL.
2. Visitors may browse the homepage, search services/offices and open public service guidance without signing in.
3. For synthetic request submission/tracking, each person uses Continue with ChatGPT and their OWN supported account. Google may be offered by the ChatGPT sign-in screen; direct Google OAuth is not implemented or independently verified here. Never share the owner's Google or ChatGPT credentials.
4. New demo students continue without manual approval. Prior untouched pending students refresh or select Refresh Access once after the update.
5. Only the owner may designate and authorize staff in People & Access. Revoked/restricted accounts require owner review.
6. Hosting uses Sites Worker, D1 and R2; it does not require the owner's laptop or a local server to stay on. Free service limits and provider availability still apply.

## Verification boundaries

Automated tests exercise two independent synthetic Sites identities, immediate student enrolment, legacy pending upgrade, revocation preservation, pending-staff denial, self-promotion denial, persistent request creation and tracking, cross-user isolation, scoped staff workflow and protected uploads. Real Google-provider login and a friend completing sign-in on a separate device have not been browser-tested. A successful deployment does not prove those provider/device interactions. Anonymous HTTP checks verify public pages and private API denial after publication.
