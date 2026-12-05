# Feature inventory

| Feature | Status / evidence |
| --- | --- |
| Branding, logo and eleven service categories | Preserved; original assets reused |
| Request submission, tracking, conversation and timeline | Covered by automated persisted workflow test |
| Assignment, allowed status transitions and reopening | Tested with synthetic identities |
| Approvals, revocation and protected owner | Tested server-side |
| Service-scoped officer permissions | Added; list/detail/actions/summary/notifications enforce scope |
| Profile | Added; display name/programme/hostel only; identity and role cannot be edited |
| Notifications | Added; persistent request-version read receipts |
| Service configuration | Added; owner can pause intake and set guidance; cards remain visible |
| Administrative audit | Added; owner-only sign-in/provisioning/configuration/permission/request actions |
| Records export | Added; owner-only database snapshot, capped at 10,000 records per table |
| Help/FAQ and sharing guide | Added; prepared searchable guidance, not a generative model |
| Google through ChatGPT | Documented supported path; separate live Google sign-in test pending |
| Direct Google OAuth, external AI/speech | Not configured or claimed as tested |
| Original optional modules/old PostgreSQL rows | Not migrated into native Site |
| Separate live student and officer workflow | Requires invited users; pending |

Do not claim full parity with the original application or all master-prompt
acceptance criteria. D1 persistence does not satisfy a specifically mandated
PostgreSQL implementation.
