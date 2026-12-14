---
description: "Use when changing authentication, authorization, Supabase keys, RLS, server endpoints, uploads, rich text, or other security-sensitive behavior."
applyTo: ["src/lib/server/**", "src/routes/**", "supabase/functions/**"]
---

# Security instructions

- Apply the global security requirements in `AGENTS.md`; this file adds security-surface details without restating them.
- Read `docs/SECURITY.md` before changing a security-sensitive surface. Apply its threat model and table-by-table permission matrix.
- Resolve authorization from the protected profile and current MFA assurance, not user-editable JWT metadata. Client-side role checks are presentation only.
- Confirm donation reads and mutations follow the published-read and owner-only-write rules in the RLS matrix.
- Validate and constrain upload type, size, ownership, path, and public visibility. Reject active content formats; never treat an uploaded filename or declared MIME type as trustworthy.
- Render validated Tiptap JSON through supported nodes and attributes only; do not use raw HTML rendering.
