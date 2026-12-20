# Configure Avanora AI (administrator guide)

The public website should NEVER ask applicants for a backend URL or API key. The site owner configures it once.

## 1. Run the API locally
`cd backend`
`python -m pip install -r requirements.txt`
Set an environment variable for one provider, such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` or `OPENROUTER_API_KEY`. Do not put secrets in GitHub.
Set `AVANORA_ALLOWED_ORIGINS` to your frontend origin (for GitHub Pages this is `https://naveen62444.github.io`).
Run `uvicorn server:app --host 127.0.0.1 --port 8001`.

## 2. Deploy privately before exposing publicly
GitHub Pages hosts static HTML and cannot run Python. Host the backend on a suitable HTTPS application host. Add authentication, rate limits, abuse prevention, logging redaction, usage budgets, and a security review before public exposure. The included prototype endpoint is unauthenticated and MUST NOT be deployed as a public paid-API proxy.

## 3. Connect the website
In `config.js`, set `aiBackendUrl` to the backend HTTPS origin. Users select the provider and paste a job description in Job Match. They never see the backend address.

## 4. Verify
Test each provider with a non-sensitive synthetic CV, then verify response parsing, error handling, costs, token limits, factuality and consent. Do not send real CVs to third-party providers until privacy information and consent are in place.

## OAuth sign-in
Create a Supabase project, run `schema.sql`, configure URL and publishable key in `config.js`, then enable Google and Azure OAuth providers with redirect URLs. Never commit provider secrets.


## Additional AI providers
The UI now lists DeepSeek, Mistral, xAI, Groq, Together, Fireworks, Perplexity, Cerebras and NVIDIA NIM in addition to the first four. The server has provider-specific fixed endpoints and environment variable names. These are *adapters*, not proof of live availability. Model identifiers, endpoint compatibility, costs and quotas change; confirm them against the provider's current documentation before activation. Set the relevant `*_API_KEY` on the server and optionally override the model with `<PROVIDER>_MODEL`.

## More sign-in providers
Google, Microsoft, GitHub, Apple and LinkedIn buttons use Supabase OAuth. Enable each provider and its redirect URLs in Supabase; some require paid developer programs or additional approval. Password reset also requires email delivery and redirect configuration.
