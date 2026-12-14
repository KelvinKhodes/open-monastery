---
description: "Use when creating or editing Svelte 5 components, SvelteKit routes, TypeScript, application configuration, or frontend behavior."
applyTo: ["src/**/*.svelte", "src/**/*.ts", "src/**/*.js", "vite.config.ts"]
---

# Svelte instructions

- Apply the global stack, language, security, and responsive requirements from `AGENTS.md`; these instructions are supplemental.
- Keep presentational components free of database queries. Load and mutate route data through the established server load/action boundaries.
- Keep component state local to the request or component. Do not introduce module-level mutable state that can leak data between server-rendered requests.
- Use semantic controls for actions and navigation; do not make a non-interactive element clickable as a substitute for a button or link.
- Consult `docs/DESIGN.md` for theme tokens and component behavior, and `docs/SECURITY.md` for rich-text data flow.
- Keep components and route data flows small and maintainable for monastery staff who are not developers.
