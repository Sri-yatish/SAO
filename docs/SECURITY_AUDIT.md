> Public-access update: homepage and service pages are now intended for anonymous visitors. Previous invitation-only viewing instructions below describe the earlier private release. For the current audience and approval workflow, follow PUBLIC-ACCESS-VERIFICATION.md. Private data still requires approved membership.

# Security review and boundaries

Implemented checks: provider-owned authentication, pending-by-default membership,
approval on every protected operation, owner-only administration/export, stable
identity rather than browser role claims, service scope, ownership and private
file checks, optimistic versions, parameterized SQL, escaped UI text, same-origin
mutation guard, body-size caps, file signatures and private metadata, safe errors,
no secret credentials in source, and isolate-local 60-mutation/minute limits.

Audit rows record first portal sign-in, profile updates, permission changes,
service configuration, announcements, assignment and status updates. They contain
actor/target identifiers, action and timestamp; no passwords or secret tokens.

Passwords, session expiry, credential recovery and MFA belong to ChatGPT. No
custom password hashing or Google token verifier is claimed in the native Site.
The Site cannot configure a visitor's MFA. CSP permits inline generated code and
styles, so a stricter nonce policy remains a hardening opportunity. Abuse counters
are isolate-local, not a distributed guarantee. Security is not perfect or an
institutional certification. This prototype should use synthetic records.

Share only with named viewers. Can edit access allows code/database administration
and must not be given to ordinary students or officers. Portal role and Site editor
role are separate. Do not make the Site public to solve invitation issues.
