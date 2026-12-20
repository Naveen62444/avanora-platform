# Avanora: requirements reconciliation

This package retains the current static Avanora frontend and records all previously discussed requirements in `feature-status.json`. **It is not a finished production application.**

## Added in this release
- Account creation, email sign-in, sign-out, manual cloud backup and restore through configurable Supabase Auth and Postgres. Requires setup; not live tested with credentials.
- SQL schema with user-scoped row-level security.
- Visible feature status chips, based on the actual current implementation.
- Original visual refresh, six template cards, browser-based PDF and DOCX text extraction from the previous update.

## Remaining requirements
- OAuth Google/Microsoft/Apple/LinkedIn setup, password reset UX, automatic multi-device conflict handling, cloud file uploads.
- Secure AI backend for OpenAI, Anthropic, Gemini, OpenRouter, Ollama and other providers; **no AI keys in GitHub Pages**.
- Full structured PDF/DOCX import, legacy DOC conversion, OCR, real DOCX/JPG export, accurate A4 pagination, ATS regression suite.
- Full cover-letter exports, editable application tracker records, formatted Excel export, complete language translations, animation, introduction video.
- End-to-end, accessibility, cross-browser and security tests.

## Setup
1. Export existing browser workspace JSON before uploading this release.
2. Create a Supabase project, run `schema.sql` in its SQL Editor.
3. Enable email sign-in and set the correct Site URL/redirect URLs in Supabase Auth.
4. Copy Supabase project URL and **publishable/anon key only** into `config.js`. Never expose a service-role key.
5. Upload the repository root contents to GitHub. GitHub Pages will host the frontend; it cannot run a Python AI backend.
6. Test sign-up, confirmation, login, cloud save and restore with two separate test accounts before using real CV data.

**Privacy:** Until configured, data remains in browser localStorage. Do not assume encryption at rest or end-to-end encryption beyond what the selected provider actually supplies.
