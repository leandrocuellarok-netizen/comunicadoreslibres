# Comunicadores Libres security notes

Last reviewed: 2026-12-09 (review 7)

## Application and data controls

- The browser uses a Supabase publishable key. This key is intended to be public; it is not a service-role credential. Never put a Supabase `service_role` key or other server secret in client code.
- Editorial authorization is based on the authenticated user's `app_metadata.role === 'editor'` claim and must also be enforced by Supabase Row Level Security (RLS). Client-side role checks are usability controls, not a substitute for database policies.
- The articles table has RLS policies for public access to published articles and editor-only writes. The article-image bucket is public for reads; upload, update, and delete policies are restricted to editors.
- Image uploads validate allowed MIME types, file size, and file signatures before storage; public verification is performed before attaching an image to an article.

## CI and deployment controls

- The deployment workflow runs lint, `npm audit --audit-level=high`, TypeScript checks, unit tests, build checks, and bounded live-route smoke tests.
- Third-party GitHub Actions are pinned to immutable commit SHAs. The build job has only `contents: read`; the deployment job receives the Pages and OIDC permissions it needs. Checkout credential persistence is disabled in read-only jobs.
- A green build is not a complete security audit and does not prove database policies, hosting configuration, or every public route are secure.

## Open risks and infrastructure boundaries

- The repository includes an `_headers` file, but this repository's current deployment workflow publishes to GitHub Pages. Do not assume that a platform-specific `_headers` file is applied by GitHub Pages. Verify response headers on the live host or configure them at a supported CDN/proxy.
- No enforced Content Security Policy has been verified. Build a report-only policy from the actual production resource inventory before enforcement.
- The ZIP expansion workflow runs on pushes of root-level ZIP files and needs `contents: write` to commit extracted files. It now rejects traversal/absolute and non-portable paths, duplicate names, encrypted entries, symlinks and other special file types; it also blocks protected directories and environment files and enforces entry/file/total-size limits. The workflow still has repository write permission because it commits extracted files. Treat ZIP uploads as trusted repository changes and review the resulting commit; consider a manually approved extraction flow if ZIP uploads will be accepted from less-trusted contributors.
- Supabase project settings, Auth configuration, storage policies, edge-function secrets, DNS, and hosting headers are external to this repository. Verify them in their respective control panels; never expose secrets in reports.

## Safe verification

Use CI, dependency audits, static inspection, and bounded public requests. Do not perform exploit attempts, brute force, or load tests against production. Distinguish findings, code changes, and independently verified corrections in every report.
