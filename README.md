# SYLLABIXAI 🎓

**One syllabus. One plan. No last-night panic.**

SYLLABIXAI is a study platform for Class 10/12 (any board), JEE / NEET / KCET aspirants, and VTU engineering students.

🌐 **Live:** https://syllabixai.vercel.app

## Features

- **SYLLBOT** — AI chatbot that answers from your own notes (with source labels) and outside them
- **ULTRA DRILL MODE** — hold 10 seconds to activate black + cream rapid revision before exams
- **Notes** — upload PDF/JPEG/other formats, OCR, Ask-your-notes in Simple / 2-mark / 5-mark / 10-mark modes, flashcards + MCQs with spaced repetition
- **Question Papers & PYQ** — per-subject papers with Download PDF and Download with Answers (detailed solved answers), PYQ intelligence (repeats, weightage, expected questions)
- **Mock Tests** — create your own test, real exam interface (3-2-1 countdown, timer, palette, Save & Next, Mark for Review), mock series, weak-topic analysis
- **Doubt Solver** — photo/typed/voice question → detailed step-by-step solution
- **Study Kit** — one-shot chapter notes packs, formula sheets, official textbook links, SGPA/percentage tools, study timer
- **Plan** — syllabus tracker, study planner, reminders, streaks
- **Login** — Google, email OTP, and email + password
- **App** — installable PWA + Android wrapper (`app/`)
- Syllabus-only personalization: subjects come only from the student's track / branch / semester / P-C cycle

Design: deep burgundy `#790B13` + warm ivory cream `#FFF0DC`, bold geometric shapes, squash/magnetic/hold-to-confirm button animations. Drill Mode: black + cream.

## Tech

- Front-end: vanilla HTML/CSS/JS (`index.html`, `app1.js`, `app2.js`, `app3.js`), PWA service worker
- Backend: Vercel serverless functions (`api/app.js`, `api/_lib.js`), private Vercel Blob storage
- AI: Google Gemini API (answers detailed, point-wise, symbols as signs θ π Δ √)
- Auth: Google OAuth, Resend email OTP, scrypt-hashed passwords, signed session cookies
- Analytics/SEO: GA4, sitemap, robots, JSON-LD structured data

## Setup

Deploy on Vercel and set these environment variables (names only — never commit values):

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | AI features (Ask, SYLLBOT, OCR, Doubt Solver, papers) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google login |
| `RESEND_API_KEY` / `OTP_FROM_EMAIL` | Email OTP login |
| `GA_MEASUREMENT_ID` | Google Analytics (optional) |
| `GOOGLE_SITE_VERIFICATION` | Search Console meta verification (optional) |
| `ADMIN_EMAIL` | Admin panel global counts (optional) |

Vercel Blob storage token is provisioned by Vercel when a Blob store is connected.

## Screenshots

Visit the live site for the current UI: landing hero with bold geometric design, dashboard with countdown/progress ring, SYLLBOT chat, and Drill Mode activation.

## License

All rights reserved © SYLLABIXAI. Source shared for viewing/portfolio; no reuse license granted yet.
