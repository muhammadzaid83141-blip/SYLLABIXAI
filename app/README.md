# SYLLABIXAI App

## Install now (PWA — recommended, no Play Store needed)
1. Open https://syllabixai.vercel.app/ in Chrome on Android.
2. Tap **Install SYLLABIXAI App** button, or browser menu (⋮) → **Install app / Add to Home screen**.
3. App opens full-screen with SYLLABIXAI icon, splash colour, offline shell.
- iPhone Safari: Share → Add to Home Screen.

## Android APK (Capacitor route — prepared, not built here)
This workspace has no Java/Android SDK, so no APK was built in this environment.
Project files here wrap the live site. To build a debug APK on a PC with Android Studio:
1. Install Node 20+ and Android Studio (includes JDK + Android SDK).
2. In this folder: `npm install`
3. `npx cap add android`
4. `npx cap sync android`
5. `npx cap open android` → Android Studio → Build → Build APK(s).
6. Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk` — install on phone (allow unknown apps).

## Play Store release (needs BOSS)
- Google Play developer account (one-time $25 fee) — payment by BOSS only.
- Signed release AAB with your own signing key (keep it safe, never share).
- Privacy policy URL: https://syllabixai.vercel.app/ (Legal → Privacy).

## Android APK — BUILT 2026-12-29 ✅
- File: `SYLLABIXAI.apk` in this folder (signed, package `app.syllabixai.study`, v1.0, Android 7.0+)
- Native WebView wrapper loading https://syllabixai.vercel.app/ with cookies/login, back-button navigation, burgundy splash/status bar, SYLLABIXAI icon.
- Install: copy APK to phone → tap it → allow "Install unknown apps" for your file manager/Chrome → Install.
- Note: Google login inside WebView may be blocked by Google policy; use email/password or OTP in app, or PWA for Google login. Play Store release still needs developer account + AAB.
