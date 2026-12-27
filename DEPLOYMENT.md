# DKMN PRINT — Cloudflare Pages

- Connect this GitHub repository in Cloudflare Pages. Select production branch `main`, no framework preset, build command `node scripts/build-pages.mjs`, output directory `dist`.
- Choose a free Pages project name. The actual `.pages.dev` hostname must be confirmed in Cloudflare; it is not reserved by this repository.
- Initial builds intentionally disable indexing. After confirming the actual production hostname, configure production environment variable `PUBLIC_SITE_URL` to that exact HTTPS origin (no path, e.g. `https://example.pages.dev`). Redeploy. Preview branches stay noindex. The build outputs `robots.txt`, canonical URLs, and a public-pages-only sitemap.
- Add exact production Auth URLs in Supabase (site URL and redirect allowlist for studio.html and teknik-servis.html); keep old links temporarily for migration until verified. Do not put service-role, SMTP or CAPTCHA secrets in this repository. Configure them in provider dashboards only.
- Test login including MFA, customer email validation, unauthorized data access, storage, and checkout with test data. No checkout enablement is included. Before search submission, verify site ownership in Search Console and submit the generated sitemap.
- The output permits only explicitly listed web files and not SQL, documentation, git data, or environment files. Add new static files to the allowlist in the build script as needed.
- HTTP security headers apply on Cloudflare Pages, not on the existing GitHub Pages host. Existing CSP meta tags remain unchanged. Noindex is search visibility control, not authorization.
