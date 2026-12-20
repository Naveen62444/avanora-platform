# Avanora

**Every future begins somewhere.**

Avanora is a privacy-conscious career workspace prototype by Naveen Pilla. Its name evokes *advance* and *aurora*, the beginning of a new day. The project aims to help people present their experience honestly and organise the next steps in their careers.

## What works in this repository

- Editable CV with live preview and six layout variants
- Optional profile photograph (browser-local)
- TXT, Markdown and JSON text import (PDF/DOCX/DOC import **not included** in this standalone build)
- Editable cover letter
- Browser Print / Save as PDF, Word-compatible `.doc` (not native `.docx`), JSON, TXT and basic text-only JPG exports
- Job application tracker with CSV export, including visa sponsorship licence Yes/No/Unknown
- Local JSON workspace backup and restore
- Basic job-description keyword comparison with role, field and country inputs
- Navigation labels in English, Spanish, French, German, Hindi and Telugu (not full-site translation)

## Run

No installation required. Open `index.html` in a modern browser. For local HTTP hosting:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Storage and privacy

Data is stored in browser `localStorage` on the current device. It is not encrypted or synced between devices. Clear-browser-data operations can delete it. Export backups regularly. Do not upload real users' CVs, keys, or application records to public GitHub.

## Limitations and roadmap

This is a functional local prototype, **not** the complete earlier multi-module CareerForge build. Supabase authentication, Google/Microsoft/Apple/LinkedIn OAuth, Google Drive/OneDrive/Dropbox sync, server-side PDF/Word parsing, native DOCX, production ATS parser testing, and live multi-provider AI are **not connected** in this package. The job matching check is a transparent keyword heuristic, not a hiring score. Image exports are simplified text images rather than pixel-perfect CV renders.

Planned: authenticated user workspaces, secure cloud backup, production document conversion, evidence-grounded AI tailoring, complete localisation, comprehensive tests and deployment.

## Project files

- `index.html`: application screens
- `style.css`: responsive original styling
- `app.js`: local data, previews, exports and checks
- `assets/avanora-logo.png`: approved brand concept

The logo concept was generated with Microsoft Copilot. Trademark and licensing clearance remains necessary before commercial use. Third-party assets and libraries retain their own rights.

## Author

Naveen Pilla · GitHub: `Naveen62444`
