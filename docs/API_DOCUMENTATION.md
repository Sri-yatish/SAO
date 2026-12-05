# Native API inventory

Swagger UI is served at `/docs` and reads `/openapi.json`. It covers the public
health and service catalog endpoints.

Every API endpoint is same-origin under `/api`. Health, service discovery and
the public events listing are available without hosted identity. Pending accounts may retrieve their own
session/configuration; protected operations require approval. Unsafe methods
require the exact Origin and `X-Requested-With: CampusConnect`. Errors use
`{detail: string}`. SQL uses bound parameters.

| Method / path | Permission and behavior |
| --- | --- |
| GET /health | Non-sensitive storage binding readiness |
| GET /services | Public service catalog and configuration |
| GET /session | Own identity, approval and service configuration |
| GET, POST /requests | Own records for students; scoped queue for staff; validated creation |
| GET, PATCH /requests/:id | Ownership/service scope; optimistic version and allowed transitions |
| POST /requests/:id/messages | Permitted participant conversation |
| POST /requests/:id/read | Version-specific persistent read receipt |
| POST /requests/:id/files | Private upload, signature/size/count checks |
| GET /files/:id | Approved and permitted request reader only |
| GET /summary | Counts restricted to own records/officer scope |
| GET /notifications | Unread request versions within permitted scope |
| PATCH /profile | Own display fields only; optimistic version |
| GET /officers | Approved officers; assignment validates target eligibility |
| GET, POST /notices | Approved readers; staff publishing |
| GET /members; PATCH /members/:id | Owner only; approvals, role and optional service scope |
| GET /service-config; PATCH /service-config/:id | Owner only; availability and guidance |
| GET /audit | Owner only, latest 100 actions |
| GET /backup | Owner only; database records, not attachment bytes |

401: sign-in needed; 403: not approved/forbidden; 404: missing or invisible record;
409: stale version; 413: bounded input/export exceeded; 429: mutation limit;
503: safe generic storage/provider failure. Do not log request bodies or tokens.
