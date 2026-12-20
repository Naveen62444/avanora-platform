# Avanora deployment: complete replacement, not a partial upload

Build: `2026-12-20-nav-auth-03`

1. Download a JSON workspace backup from the old site.
2. Extract this ZIP. Upload **all files and folders together**, including `index.html`, `app.js`, `style.css`, `account.js`, `enhancements.js`, `ui.js`, `prepare.js`, `config.js`, `assets/` and `backend/`, into the repository root. Replace existing files. Do not upload the enclosing folder as an extra directory.
3. Check the GitHub repository `main` branch has exactly one root `index.html`.
4. Wait for GitHub Pages Actions deployment to complete successfully.
5. Open the site in a private browser window. The footer must show **Avanora build 2026-12-20-nav-auth-03**. If it doesn't, the deployed code is stale.
6. Check Home, Resume Studio, Cover Letter, Applications, Job Match, Prepare, AI Assistant. The selected tab must match the displayed workspace; the homepage hero must only appear on Home.
7. Click Sign in / My account. The Avanora logo and two-column sign-in screen should appear. Authentication buttons require Supabase provider setup.

GitHub Pages does not host the Python AI backend. Never put API keys in the repository. This package does not include live AI credentials or a production security audit.
