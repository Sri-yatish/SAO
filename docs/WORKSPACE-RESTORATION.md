# Student Workspace restoration — 19 November 2026

## Reference comparison

Inspected the original CampusConnect Shell, StudentDashboard, FeatureCards, PortalDiscovery, service topics, screen/status reports and saved premium-polish screenshot. Revisited the four supplied references in Downloads/IIML_Nexus: Brand Prompt, Master Prompt, three-page Screen Blueprint PDF and Student Dashboard HTML. These are reference material; later user instructions control the final name, exact uploaded logo and preferred green workspace. Old cyber/neon styling, Nexus branding and sample localStorage records are not restored.

The original React application contains the richer dashboard and additional workflows. The first native GPT Sites release preserved the core request workflow but simplified the interface; it did not migrate every React/FastAPI feature. The original project remains untouched by this restoration. A source checkpoint branch, checkpoint/pre-dashboard-restoration-20261119, preserves hosted version 3 at 7dafec70f2d315d7ced3a8be346bae7f72f8aca8.

## Restored presentation

- Green Student Workspace sidebar with the original service/category destinations, plus separate account/staff/owner sections.
- Fuller dashboard: search, campus welcome hero, five quick actions, four saved-data counters, three campus-directory cards, all eleven request-service shortcuts, six office cards, recent requests and the existing three analytics panels.
- Right-hand campus-life, announcements, upcoming-events and help panels. No invented institutional events, dates, attendees, contacts or placement statistics.
- Search across public service/office descriptions and, for approved members, their permitted saved requests and officer announcements. Protected results use the existing scoped APIs.
- Academics, events and appointment guidance destinations expose meaningful existing enquiry actions while stating which integrations are unavailable.
- Original logo/image assets retained; one original events SVG copied from CampusConnect. No redrawn logo or new artwork.

## Preserved and incomplete

No backend APIs, migrations, database schema, access rules, secret values, existing stored records or file bindings changed. The Worker's public page-shell allowlist includes search/campus paths so refreshes and direct links work. Existing public audience and URL remain; private actions still require sign-in and owner approval.

This is a visual/navigation restoration, not full parity with the original React app. The hosted version still lacks the original campus-content CMS, dated event/calendar module, appointment scheduler, campus/programme eligibility catalogue, internal-only staff notes, notice expiry/read tracking, feedback and full institutional integrations. Guidance pages do not claim these work. Original local PostgreSQL records are not silently imported into hosted D1.

## Validation

Run npm test, npm run build and npm run validate. New VM-based frontend tests check complete service/office navigation, permissions in navigation, scoped search, escaping, API-derived counters, stale-result handling and image paths. Existing backend tests cover persistence, student/officer workflow, approval/revocation, isolation, uploads, notifications, audits and restore.

Responsive CSS covers desktop, tablet and phone, including a mobile search row, collapsible scrollable sidebar, wrapping actions and adaptive grids. Browser screenshots and full real-device visual inspection have not been performed for this restoration; static/VM tests do not establish pixel-level visual parity.

Live HTTP verification after version 4 caught missing server-shell routes for /search and /campus. Added these public HTML destinations and a direct-load/refresh regression test without changing protected API routes. The corrected release has 25 passing tests; final anonymous HTTP/image checks are recorded outside source in workspace-restoration-verification.json.
