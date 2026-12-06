## FacilityCare feature structure
- Keep the browser-only FacilityCare domain model and deterministic personnel matching under `src/lib`, shared demo state in a React context under `src/context`, reusable workspace chrome under `src/components`, and navigable screens in TanStack file routes; this keeps the prototype replaceable and prevents route-specific duplication.
- Run weekly report summaries through a server function with bounded report fields so AI Gateway credentials and prompts stay out of browser code.
