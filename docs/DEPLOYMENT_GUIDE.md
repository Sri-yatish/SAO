> Public-access update: homepage and service pages are now intended for anonymous visitors. Previous invitation-only viewing instructions below describe the earlier private release. For the current audience and approval workflow, follow PUBLIC-ACCESS-VERIFICATION.md. Private data still requires approved membership.

# Native deployment and access guide

Live Site: https://iiml-approved-campus-portal-anand.bs-ai-ba-off-1495.chatgpt.site

The hosting manifest preserves the existing project ID and declares DB/D1 and
BUCKET/R2. Runtime PORTAL_OWNER_EMAIL is configured privately. No Render,
Supabase or laptop server is needed. Sites handles HTTPS, identity and storage.
Build source through `scripts/build.mjs`, test, validate, push through the Sites
source workflow, and deploy the exact matching saved artifact. Keep migrations
immutable and use additive changes. A code rollback does not restore data/files.

For sharing: ChatGPT → Sites → this Site → Share → choose selected people/named
external viewers → enter the exact ChatGPT account email → Can view → Save.
Confirm the person appears in the access list. Do not choose Anyone on the
Internet or grant Can edit to ordinary portal users. The viewer first signs in;
then the owner opens People & Access, selects Student or Staff officer, chooses
optional staff service scopes, checks Approved and saves. Both roles use the same
link. Sharing alone does not grant an officer role.

Google: the visitor uses Continue with Google on ChatGPT's sign-in screen when
available for their account and must use the invited email. A separate Google
OAuth client has not been configured in this Site.

Backup: owner downloads Audit & Backup → Records Backup and separately downloads
private attachment files. Store exports securely outside Git. Local restore was
tested into an empty schema; no destructive hosted restore endpoint is exposed.
Sites does not provide a built-in combined database-and-files backup/restore
workflow. Full recovery still requires administrator procedures and validation.
Hosting is subject to the account's usage/storage limits; it is not guaranteed
free forever. No purchases are authorized by these instructions.

References:
https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites
https://help.openai.com/en/articles/4936824-changing-your-account-sign-in-method
