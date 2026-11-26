# FacilityCare Prototype Plan

## Outcome
Build a responsive FacilityCare school facilities issue-management demo with role-specific dashboards and persistent browser-only sample data.

## Work
1. Replace the starter screen with a role-aware FacilityCare shell: collapsible navigation, top bar, breadcrumbs, profile menu, demo role switcher, and notification center.
2. Add mock records and localStorage-backed state for reports, personnel, users, locations, notifications, settings, and feedback. Keep the matching score model in a separate deterministic utility, with visible weighted criteria.
3. Build functional routes for administrator overview, issue list/details, matching, personnel/profile, locations, analytics/CSV, user management, and settings; reporter dashboard, submission form and own reports; maintenance dashboard and own assigned tasks.
4. Wire report CRUD, validation, personnel assignment, status timeline updates, progress/resolution notes, ratings, unread notifications, filters/search/sorting/pagination, and demo data across roles.
5. Apply a school-operations visual system with semantic color tokens, responsive layouts, charts and accessible interactions. Validate routing, key user flows, tests, and preview diagnostics.

## Technical details
- Use the project's existing TanStack Router; React Router is not compatible with this fixed app template.
- Keep all demonstration data in localStorage; do not add a backend, authentication service, or AI integration.
- Keep matching simulation isolated from UI code so the thesis algorithm can replace it later.
