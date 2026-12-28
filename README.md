# Avanora

**Every future begins somewhere.**

Hi, I'm Naveen. 👋

If you've ever job hunted, you know the feeling: one CV, twenty adverts, a spreadsheet you forgot to update, and a quiet worry that nobody is reading any of it. I built Avanora to make that part of life a bit calmer.

It helps you write your CV, check it against a real job, keep track of where you've applied and practise for the interview. One thing matters to me above the rest: **it shouldn't make things up about you.** When something is missing, it's designed to ask.

*Built by me, with coding help from Claude.*

## What's inside

**Documents.** Write your CV or cover letter and watch the page change as you type. Pick from six designs, add a photo if you like, and download it as PDF or Word (text, JSON and image work too).

**Import.** Already have a CV? Drop in a PDF, Word or text file, or your LinkedIn data export. You get to check what it understood before anything is saved, because CV layouts can be awkward.

**CV reviewer.** My favourite part. Give it your CV and a job advert, and it walks you through it one step at a time.

**LinkedIn.** It interviews you first, then points out what's holding your profile back and helps you rewrite it.

**Job match and Applications.** Compare keywords, make a version of your CV for one job, and keep a record of every application.

**Prepare.** Plan your interview, turn your experience into stories, and run a mock interview that scores your answers.

**And the fun bits.** A day and night switch, a living background, and a weather button if you fancy some rain.

## How the CV reviewer works

1. You add your CV and paste the whole job advert.
2. It shows you what screening software is likely to read, and what might trip it up.
3. It works out what the employer is probably looking for, and matches that to what you can prove.
4. It reads your CV like a busy recruiter and gives it a score out of 100.
5. It asks for your real numbers.
6. It suggests a rewrite. You keep, edit or bin every change.
7. You see before and after, pick a design and download.

The score looks at must-haves you can show (40), the six-second test (20), results rather than duties (20), the advert's own words (10) and a readable layout (10). It's an AI's opinion of the fit. It is **not** the score an employer's system gives you.

## Do I need an AI key?

Not to get started. Writing, designing, importing, downloading, tracking and the basic file check all work without one. You'll need your own key for scoring, rewriting, LinkedIn help and the mock interview.

## Try it

There's nothing to build or install for the site itself. From this folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. Please don't just double-click `index.html`, as sign-in and a few other things need a real web address.

## What I built it with

I kept it simple on purpose: **HTML, CSS and plain JavaScript**, with no framework. Your work is saved in your own browser. Sign-in and cloud backup (through Supabase) and the AI features are both optional.

I leaned on some great free libraries: **pdf.js** to read PDFs, **Mammoth** to read Word files, **JSZip** for LinkedIn exports, **docx** to create Word files, **html2canvas** for images and **supabase-js** for accounts. The fonts are Sora and Manrope from Google Fonts. Live weather comes from **Open-Meteo** (free for non-commercial use), and voice answers use your browser's own speech recognition.

### Files
```
index.html       all the screens
style.css        themes, layout, CV designs
js/store.js      saved data and cleaning
js/forms.js      editor forms and the CV page
js/preview.js    live preview, design picker, animations
js/import.js     reading and sorting CV files
js/export.js     PDF, Word and other downloads
js/ai.js         talking to the AI provider
js/help.js       how-to-get-a-key guide
js/app.js        navigation, documents, applications
js/tailor.js     tailored CV and cover letter
js/checks.js     file, keyword and date checks
js/reviewer.js   CV reviewer
js/linkedin.js   LinkedIn optimiser
js/coach.js      stories, mock interview, gap plan
js/rich.js        the description box toolbar and formatting menu
js/typewriter.js  the typewriter on the home page
js/world.js       scenery and lighting over the background (?level=0 to 9 previews each stage)
js/kit.js        shared helpers for the three above
js/scene.js      sky and weather
js/life.js       background animation
js/shell.js      sign-in window
js/i18n.js       menu translations
account.js       Supabase sign-in and backup
prepare.js       interview plan and evidence bank
config.js        your public Supabase settings
schema.sql       database table and security rules
assets/          logos and background art
backend/         an earlier optional Python AI server, not used by the current screens
```

## Where your information goes

```mermaid
flowchart LR
  F[Your CV file] --> B[Your browser]
  B --> S[(Browser storage)]
  B -- only when you use AI, with your key --> AI[Claude, OpenAI, Gemini or OpenRouter]
  B -- only if you sign in and back up --> DB[(Supabase)]
  B -- only if you press live weather --> W[Open-Meteo]
```

There is no Avanora server in the middle. Files are read in your browser. When you use an AI feature, the CV and job text it needs are sent straight to the provider you chose.

## The database
It's deliberately small. There's one table, `public.workspaces`:

| Column | Type | Meaning |
|---|---|---|
| `user_id` | uuid, primary key | the signed-in user |
| `workspace` | jsonb | their documents and applications |
| `updated_at` | timestamptz | last backup |

Row Level Security is on: a signed-in user can only read, add, change or delete their own row, and anonymous visitors have no access.

Cloud backup covers **documents and applications only**. Reviewer, LinkedIn and interview work stays in the browser; use **Settings > Download backup** to keep it.

### Set up sign-in
1. Create a project at supabase.com.
2. Open the SQL Editor and run `schema.sql`.
3. Put the project URL and **publishable** key in `config.js`. Never put a `service_role` key there.
4. Under Authentication > URL Configuration, add your site address.
5. Turn on the providers you want (Google, Azure for Microsoft, GitHub, Apple, LinkedIn OIDC), each with its own client ID and secret.

## Connecting an AI
Open **AI assistant** in the app, pick a provider, paste your key and press **Test key**. That's it. Stuck? **Get help** on that page walks you through each provider.

| Provider | Default model |
|---|---|
| Claude (Anthropic) | `claude-sonnet-5-6` |
| OpenAI | `gpt-4.1-mini` |
| Google Gemini | `gemini-3.5-flash-lite` |
| OpenRouter | `openai/gpt-4.1-mini` |

You can type a different model name. Providers retire models, so if you see a "model not available" error, change it there (defaults live at the top of `js/ai.js`).

- The key is kept only in that browser tab and is forgotten when you close it.
- Your provider may charge you, and its privacy terms apply.
- The optional job-post web search needs a Claude key with web search enabled.
- Google's Gemini terms require paid services for apps offered to users in the UK, EEA or Switzerland. Check them before inviting others.

**Never commit an API key to this repository.**

## Putting it online
Any static host will do. For GitHub Pages: repository **Settings > Pages > Deploy from a branch > main / root**. You can add your own domain on the same screen. Cloudflare Pages works too.

## The honest bit
Avanora is a personal project, and it isn't perfect.

- Layout detection and CV sorting are best efforts. Always check what was read.
- The AI can be wrong. Read every suggestion before using it.
- Browser storage is not encrypted and can be cleared. Keep backups.
- Sign-in needs your own Supabase project before it works.

## Credits
- Social sign-in icons come from the CC0 "SVG Logos" set. The brands remain their owners' trademarks.
- The Avanora logo concept was generated with Microsoft Copilot; get trademark clearance before commercial use.
- Third-party libraries keep their own licences.
