# Native GPT Site project overview

IIM LUCKNOW STUDENT AFFAIRS PORTAL is a student-led academic prototype. This
deployment uses a JavaScript Worker, Cloudflare D1 and private R2 storage supplied
by GPT Sites. The original React/FastAPI/PostgreSQL project is separate and
preserved. Do not present the native Site as a FastAPI/PostgreSQL deployment.

```mermaid
flowchart LR
  Visitor[Approved student or officer] --> Gate[GPT Sites sharing and ChatGPT identity]
  Gate --> UI[Existing green portal interface]
  UI --> API[Same-origin Worker API]
  API --> Policy[Approval, role, ownership and service scope checks]
  Policy --> D1[(D1 persistent records)]
  Policy --> R2[(Private R2 attachments)]
```

Sign-in uses ChatGPT identity. Google is an account sign-in option on ChatGPT's
authentication screen where supported; a separate direct Google OAuth flow is
not configured in this application. No password database, secret client key or
local setup wizard is needed by visitors. Hosted sign-in supplies a stable
Site-specific user ID, email and available display name.
