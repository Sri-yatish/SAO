# Native Site test report

Executed: `npm test` — 18 tests passed. `npm run build` and `npm run validate`
also pass. Synthetic identities and fresh real SQLite schemas exercise the
D1-compatible API; R2 uses an in-memory test adapter. These are not real Google
accounts or a separately signed-in live student/officer browser test.

| Feature | Expected / observed | Result | Remaining limit |
| --- | --- | --- | --- |
| Student/officer workflow | Persist report, assign, respond, resolve, reopen | Passed | Separate live users pending |
| Approval/revocation/owner | Pending denied; revoked identity immediately denied; owner protected | Passed | Site sharing separately controlled |
| Cross-user access | Different student cannot read or mutate report/files | Passed | Repeat with real invited users |
| Service scope | Unrelated staff denied lists/detail/actions/summary | Passed | Institutional department mapping not verified |
| Profile | Display fields persist; email/role changes rejected | Passed | Provider identity stays delegated |
| Configuration | Paused intake denied; previous reports retained; stale updates rejected | Passed | Guidance requires verified content |
| Notifications | Version-based receipts preserve rapid unread updates | Passed | Refresh-driven, not push delivery |
| Attachments | Ownership, signature, count and size enforced | Passed | Hosted R2 upload with separate users pending |
| CSRF/input/abuse | Origin/header checks, safe errors, mutation cap | Passed | Rate counter is isolate-local |
| Backup | Owner export restores into fresh local schema with FK check | Passed | R2 files and hosted restore not included |
| Frontend scripts | Combined core/extensions syntax and route checks | Passed | Current visual QA recorded separately |

Prior release: desktop homepage and 375px request form checked visually; live
homepage/report/images/health returned 200, identity-less requests returned 401,
six hosted tables and approved owner verified. Do not treat that as a visual
test of every newly added page. A rendered issue in service guidance was caught
by syntax tests and fixed before publication.
