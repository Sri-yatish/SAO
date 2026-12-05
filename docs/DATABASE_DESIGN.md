# Native database design

Schema source: `backend/db/schema.ts`; generated immutable migrations: `backend/drizzle/`.
0000 creates the six original tables. 0001 adds profile/service-scope columns and
service configuration, read receipts and administrative audit tables. 0002 adds
the read-version column. Migrations are schema-only and preserve existing rows.
Sites applies pending hosted migrations when publishing. Test schemas are isolated.

```mermaid
erDiagram
 portal_members ||--o{ portal_requests : submits
 portal_members ||--o{ portal_requests : assigned
 portal_requests ||--o{ portal_messages : conversation
 portal_requests ||--o{ portal_updates : timeline
 portal_requests ||--o{ portal_files : attachments
 portal_members ||--o{ portal_reads : reads
 portal_requests ||--o{ portal_reads : versions
 portal_members ||--o{ portal_audit : acts
 portal_members ||--o{ portal_notices : publishes
```

`portal_service_config` holds optional overrides for the fixed service catalogue.
No fake student accounts, notices or service integrations are seeded. New members
default to pending student access; only the configured verified owner identity
is initially approved as owner. R2 holds file contents; D1 contains protected
metadata. SQL parameters are bound, and foreign keys enforce relationships.
