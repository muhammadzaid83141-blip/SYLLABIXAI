# SYLLABIXAI Launch Kit — make it popular

Live: https://syllabixai.vercel.app/
Tagline: One syllabus. One plan. No last-night panic.
Audience: Class 10/12 any board, JEE, NEET, KCET, VTU.

Already live (done by KAI): sitemap.xml, robots.txt, canonical, OG/Twitter
cards with 1200×630 share image, JSON-LD (WebSite/SoftwareApplication/FAQ),
share buttons (WhatsApp/Telegram/X/LinkedIn/copy), referral invite in
Profile, installable PWA.

---

## 1. Google Search Console (BOSS — 5 minutes, only you can do this)

1. Open https://search.google.com/search-console and sign in with your Google account.
2. Click **Add property** → choose **URL prefix** (right side).
3. Enter exactly: `https://syllabixai.vercel.app/` → Continue.
4. Choose verification method **HTML tag**. Google shows a tag like:
   `<meta name="google-site-verification" content="XXXX">`
5. Copy ONLY the `XXXX` value (the content part). Do not send it in chat if
   you prefer — add it yourself:
   - Vercel → project **syllabixai** → Settings → Environment Variables
   - Add: Name `GOOGLE_SITE_VERIFICATION`, Value = the XXXX, Environment: Production → Save
   - Tell KAI "verification added" → KAI redeploys and checks the tag is live.
   (Alternative: paste the full tag to KAI and KAI adds it to the site code.)
6. Back in Search Console, click **Verify**. It should say ownership verified.
7. Left menu → **Sitemaps** → enter `sitemap.xml` → Submit.
8. Top search bar (URL Inspection) → paste `https://syllabixai.vercel.app/`
   → **Request indexing**.
9. Check back in 2–7 days: Performance report shows searches/clicks.

Note: a free `*.vercel.app` subdomain can be verified with the URL-prefix +
HTML-tag method above. Domain property (DNS) needs your own domain later.

## 2. Bing Webmaster Tools (5 minutes)

1. Open https://www.bing.com/webmasters → sign in.
2. **Add site** → `https://syllabixai.vercel.app/`
   (or "Import from Google Search Console" after step 1 — one click).
3. If manual: choose meta-tag verification, copy the `content` value of
   `<meta name="msvalidate.01" content="XXXX">`.
4. Add in Vercel env vars: `MSVALIDATE_01` = XXXX (Production), tell KAI to redeploy.
5. Verify → Sitemaps → submit `https://syllabixai.vercel.app/sitemap.xml`.
Bing also feeds DuckDuckGo/Yahoo search.

## 3. Analytics (pick one, free)

- **Vercel Analytics**: Vercel → syllabixai → Analytics → Enable (free tier).
  Then tell KAI to add the script tag. Privacy-friendly, no cookie banner fuss.
- **Google Analytics 4**: analytics.google.com → create property → copy
  Measurement ID `G-XXXX` → give the ID to KAI to add. More detail, heavier.
Recommendation: start with Vercel Analytics.

## 4. Launch posts (copy-paste, no personal details)

### WhatsApp / Telegram (class groups — highest impact first)
> 📚 SYLLABIXAI is live — free study app for Class 10/12, JEE, NEET, KCET & VTU.
> ✅ Question papers + PYQ with detailed answers (PDF)
> ✅ Upload your notes, ask SYLLBOT anything
> ✅ Mock tests with real exam interface
> ✅ ULTRA DRILL MODE for last-night revision
> One syllabus. One plan. No last-night panic.
> 👉 https://syllabixai.vercel.app/

### Instagram caption / Reel text
> Last-night panic? Not anymore. 🔥
> SYLLABIXAI — papers with answers, PYQ analysis, notes AI, SYLLBOT chatbot,
> mocks & ULTRA DRILL MODE. Class 10/12 • JEE • NEET • KCET • VTU. Free.
> Link in bio 👆 syllabixai.vercel.app
> #VTU #KCET #JEE #NEET #Class10 #Class12 #StudyGram #ExamPrep #StudentLife

### LinkedIn
> Launching SYLLABIXAI 🚀
> A free study platform for Class 10/12 (any board), JEE, NEET, KCET and VTU students:
> syllabus-only dashboard, question papers with detailed solved answers, PYQ
> intelligence, notes AI + SYLLBOT chatbot, mock tests with a real exam
> interface, study planner and ULTRA DRILL MODE for night-before revision.
> Try it: https://syllabixai.vercel.app/ — feedback welcome!
> #EdTech #Students #VTU #JEE #NEET #KCET

### Reddit (r/Indian_Academia, r/Btechtards, r/JEENEETards, r/vtu — read each sub's self-promo rules first, post as "I built this, feedback?")
> I built a free study app for Class 10/12, JEE/NEET/KCET and VTU students — papers with detailed answers, PYQ analysis, notes AI chatbot (SYLLBOT), mock tests, and a 10-second-hold "ULTRA DRILL MODE" for night-before revision. It's free, no ads: https://syllabixai.vercel.app/ — would love honest feedback on what to add next.

### Product Hunt (later, when APK + domain ready)
Tagline: "One syllabus. One plan. No last-night panic."
First comment: explain the problem (scattered papers/notes, generic apps),
the syllabus-only approach, SYLLBOT + Drill Mode, free for students, ask for feedback.

### X / Twitter
> SYLLABIXAI is live 🚀 Papers with answers, PYQ, notes AI, SYLLBOT, mocks &
> ULTRA DRILL MODE — for Class 10/12, JEE, NEET, KCET & VTU. Free 👇
> https://syllabixai.vercel.app/

## 5. Where students actually are (backlinks + communities)

- Class/college WhatsApp & Telegram groups (start here — fastest first 100 users)
- Telegram channels for VTU/KCET/JEE/NEET notes & PYQ
- Reddit: r/vtu, r/Btechtards, r/Indian_Academia, r/JEENEETards, r/karnataka
- Discord study servers (JEE/NEET/VTU communities)
- Quora answers: "Where can I get VTU question papers with answers?" etc.
- YouTube: Shorts demoing Drill Mode + SYLLBOT (link in description/pinned comment)
- Instagram Reels: 15-second "hold 10 seconds → drill mode" hook
- College notice boards / class reps / fests (QR code to the site)
- Product Hunt + Indie Hackers launch posts
- Free directories: AlternativeTo, SaaSHub, StartupStash (submit listing)

## 6. Weekly popularity routine

1. Post 2–3 Reels/Shorts: one PYQ trick, one SYLLBOT answer, one Drill Mode demo.
2. Answer 3–5 Quora/Reddit study questions helpfully, link only when relevant.
3. Share in 2 new student groups (ask admin permission, don't spam).
4. Check Search Console Performance: which searches bring clicks → make content for those.
5. Ask happy users to use the in-app invite/referral (Profile → invite friends).

## 7. Later upgrades that boost trust/ranking

- Own domain (getsyllabixai.com was $11.90/yr) → better branding, OTP to all
  students, Search Console domain property.
- Android APK / Play Store listing → "app" searches + installs.
- Student testimonials + screenshots on landing page.
