# Bring your own API key (BYOK)

The AI Assistant accepts an optional provider API key in a password field. It is held in page memory only, not saved in localStorage, cookies or Git. Clear it after use. A page reload clears it.

**Important:** The browser sends the key to the configured Avanora backend. Use HTTPS and a server you trust. Do not enable this on a public deployment until the backend explicitly supports ephemeral keys, user authentication, request limits, no secret logging, and appropriate privacy notices. The current backend may still require server-managed credentials.

Get API credentials from your chosen provider's official developer console (e.g. OpenAI Platform, Anthropic Console, Google AI Studio, OpenRouter). Chat subscriptions and API billing are separate. Never enter a key on an untrusted site.

Social sign-in buttons use Supabase OAuth and need each provider enabled with callback URLs and credentials. Icons are illustrative; buttons alone do not enable sign-in.
