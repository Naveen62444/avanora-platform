# Avanora integration update

Added: optional server-side AI adapters for OpenAI, Anthropic, Gemini and OpenRouter; OAuth buttons (Google/Microsoft via Supabase); 15-second best-effort cloud autosave; browser DOCX/JPG export; local ATS field diagnostics; multilingual greeting carousel with pause/reduced-motion.

**Not production ready:** Backend has no user authentication, per-user quotas, abuse controls or deployment configuration; DO NOT expose publicly until secured. Provider credentials and models must be configured and live tested. OAuth requires provider configuration in Supabase and identity platforms. Autosave is last-write-wins and does not resolve concurrent edits. DOCX export is text-based, not layout-faithful; JPG depends on CDN html2canvas. Advanced ATS parser comparison, full translations, actual intro video, and production penetration/security tests remain outstanding.

To run backend locally: `cd backend && pip install -r requirements.txt && AVANORA_ALLOWED_ORIGINS=http://localhost:8000 uvicorn server:app --reload`. Set provider API keys as server environment variables. GitHub Pages cannot run the backend. For public use, deploy backend behind authentication and rate limits.

Supabase OAuth: enable Google and Azure providers in Authentication, register redirect URLs, and configure the Supabase URL/publishable key in `config.js`.


## Authentication redesign and expanded AI options
Avanora now uses an original two-column authentication dialog with the approved logo, typographic form, and CSS-only CV illustration. Added password reset and GitHub/Apple/LinkedIn OAuth adapter buttons, requiring Supabase configuration. Nine additional AI adapter choices were added with fixed server-side endpoints; provider availability is unverified.
