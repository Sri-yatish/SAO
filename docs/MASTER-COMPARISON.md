# Master prompt comparison — before this update

The source prompt was read completely. The latest user decision is GPT Sites
only. The original React/FastAPI/PostgreSQL application remains preserved;
this native Site uses a JavaScript Worker, D1 and R2. These are different
deployments. FastAPI/PostgreSQL-specific acceptance criteria are not fulfilled
by calling D1 PostgreSQL or a Worker FastAPI.

Checkpoint: `checkpoint/pre-master-audit-20261119`, commit
`4b53e8f4b042fd773794804b602351a7d2434bc3`.

| Requirement | Starting status | Planned action |
| --- | --- | --- |
| Logo, green branding, eleven service categories, responsive layout | Working; previously checked | Preserve |
| Student reports, officer assignment/status, responses, timeline | Eleven local tests passed | Preserve and expand coverage |
| Persistent records and private files | Hosted D1/R2 verified | Preserve |
| Owner approvals, immediate revocation, student ownership checks | Working in tests; live owner verified | Preserve |
| Separate live student/officer end-to-end test | Not executed | Requires invited users with separate sign-ins |
| Profile, notifications, service configuration, administrative audit | Missing | Implement with real persistent APIs |
| Department restrictions | Missing; all approved staff have full queue access | Add optional service scopes; preserve unrestricted existing staff |
| Backup | Missing in native Site | Owner-only database export; document separate attachment backup and restore limitations |
| Google login | No separate Google OAuth | Retain hosted identity; explain Google through ChatGPT's supported sign-in screen |
| MFA, session expiry, password hashing | Delegated to ChatGPT | Document provider boundary; no new password database |
| Help/FAQ | Missing | Add searchable prepared guidance; do not describe it as generative AI |
| External AI or speech model integration | Not configured | Document credential/approval boundary; never invent keys or send student records |
| Other original optional screens and old records | Not migrated | Keep original source/data intact; do not claim parity |
| Native API/database/security/test/demo/research/team documents | Missing | Add accurate native deployment handover |
| GitHub | Original project has review branches | Prepare native source handover without overwriting original files |

Implementation order: persistent administration/security additions, profile and
notifications, help and login guidance, tests and documentation, private update,
live endpoint/schema checks and explicit remaining actions. No invitations or
audience changes are made without named recipients and an invitation request.
