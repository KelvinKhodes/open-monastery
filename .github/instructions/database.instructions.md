---
description: "Use when changing Supabase Postgres schemas, SQL migrations, database functions, grants, or row-level security policies."
applyTo: ["supabase/migrations/**", "supabase/**/*.sql"]
---

# Database instructions

- Read `docs/ARCHITECTURE.md` for the canonical table inventory and `docs/SECURITY.md` for table-specific RLS requirements before editing schema or policy.
- Preserve the documented role model, 30-day trash and restore behavior, and `content_revisions` history. Keep soft-deleted rows unavailable to anonymous readers.
- Enable RLS on every exposed table. Policies must explicitly scope anonymous reads to published, non-deleted public content and staff writes to the required role. Do not rely on UI checks.
- Keep migrations forward-only where practical, additive, reviewable, and safe for existing rows. Include constraints, indexes, grants, and rollback considerations in the change review.
- Preserve UUID event identifiers for a future `volunteers.event_id` foreign key. Volunteer records and management are out of MVP scope.
- Validate the intended policy behavior for anonymous, editor, and owner roles, including MFA assurance for staff operations.
