import { put, get } from '@vercel/blob';
import crypto from 'node:crypto';
import {
  hasBlob, hasAI, loadUser, saveUser, deleteUser, deleteUserRecord, deleteBlob,
  publicUser, ensureDefaults, hashPw, checkPw, signSession, sessionEmail, cookie,
  json, readBody, aiText, cleanAI, deepClean, parseAIJson, STYLE, uid,
  refCodeFor, saveRefIndex, loadRefEmail, loadSettings, saveSettings, countBlobs,
  hasGoogle, hasOTP, googleRedirectUri, loadJsonBlob, saveJsonBlob, deleteJsonBlob,
  signValue, verifyValue, hashOtp, otpMatches, saveProfileBlob, deleteProfileBlob,
} from './_lib.js';

const s = (v, n = 500) => String(v ?? '').slice(0, n);
const adminEmail = () => String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();

function profileCtx(u) {
  const p = u.profile || {};
  return [p.track, p.cls, p.board, p.branch, p.semester, p.cycle].filter(Boolean).join(' ');
}
function ownCounts(u) {
  return {
    notes: (u.notes || []).length, files: (u.files || []).length,
    mocks: (u.mocks || []).length, papers: (u.papers || []).length,
    cards: (u.cards || []).length, referrals: u.referrals || 0,
    stateKeys: Object.keys(u.state || {}),
  };
}
function launchChecklist() {
  return [
    { item: 'Vercel Blob database connected (BLOB_READ_WRITE_TOKEN)', done: hasBlob() },
    { item: 'AI key added (GEMINI_API_KEY) and redeployed', done: hasAI() },
    { item: 'ADMIN_EMAIL set in Vercel env for global admin stats/toggles', done: !!adminEmail() },
    { item: 'SESSION_SECRET set in Vercel env', done: !!process.env.SESSION_SECRET },
    { item: 'Google sign-in (GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET)', done: hasGoogle(), note: hasGoogle() ? 'configured' : 'pending-keys' },
    { item: 'Email OTP (RESEND_API_KEY + OTP_FROM_EMAIL)', done: hasOTP(), note: hasOTP() ? 'configured' : 'pending-keys' },
    { item: 'Custom domain', done: false, note: 'optional, free Vercel subdomain in use' },
  ];
}

// Ask the AI for JSON, parse/repair it, retry once with a repair prompt.
async function aiJson(prompt, imageBase64, imageMime) {
  const first = await aiText(prompt, imageBase64, imageMime, { raw: true });
  let parsed = parseAIJson(first);
  if (parsed) return deepClean(parsed);
  const repaired = await aiText(
    'Convert the following into VALID JSON only. No markdown, no explanation, no code fences. Keep every string value, using real symbol signs (θ π Δ √) and no LaTeX.\n\n' + s(first, 30000),
    null, null, { raw: true },
  );
  parsed = parseAIJson(repaired);
  if (parsed) return deepClean(parsed);
  const e = new Error('AI returned invalid JSON. Please try again.');
  e.code = 'AI_BAD_JSON';
  throw e;
}

const ALLOWED_MIME = /^(image\/(png|jpe?g|gif|webp|bmp|svg\+xml|heic|heif)|application\/(pdf|msword|vnd\.openxmlformats-officedocument\..+|vnd\.ms-.+|vnd\.oasis\.opendocument\..+|zip|x-zip-compressed|epub\+zip|rtf|json)|text\/(plain|markdown|csv|rtf)|audio\/.+|video\/(mp4|webm|quicktime))$/i;

const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
async function creditReferral(refRaw, newUser) {
  const ref = String(refRaw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  if (!ref || ref === newUser.refCode) return;
  const referrerEmail = await loadRefEmail(ref);
  if (!referrerEmail || referrerEmail === newUser.email) return;
  const referrer = await loadUser(referrerEmail);
  if (!referrer) return;
  ensureDefaults(referrer);
  referrer.referrals = (referrer.referrals || 0) + 1;
  await saveUser(referrer);
}
// Create-or-link an account from a verified identity (Google / email OTP).
async function upsertVerifiedUser(email, { provider, sub, name, picture, profile, ref }) {
  let u = await loadUser(email);
  const isNew = !u;
  if (isNew) {
    u = ensureDefaults({
      email, pw: null, createdAt: Date.now(),
      profile: { ...(profile || {}), ...(name && !(profile || {}).name ? { name } : {}), ...(picture && !(profile || {}).photo ? { photo: picture } : {}) },
      notes: [], files: [], mocks: [], papers: [], cards: [], state: {},
      referrals: 0, refCode: refCodeFor(email), auth: {},
    });
  } else {
    ensureDefaults(u);
    u.auth = (u.auth && typeof u.auth === 'object') ? u.auth : {};
    if (name && !u.profile.name) u.profile.name = name;
    if (picture && !u.profile.photo) u.profile.photo = picture;
  }
  u.auth[provider] = { sub: sub || email, linkedAt: (u.auth[provider] || {}).linkedAt || Date.now(), lastLoginAt: Date.now() };
  // Parallel writes: sequential Blob puts were a big chunk of login delay.
  await Promise.all([
    saveUser(u),
    (u.profile && Object.keys(u.profile).length) ? saveProfileBlob(email, u.profile) : Promise.resolve(),
    isNew ? saveRefIndex(u.refCode, email) : Promise.resolve(),
    isNew ? creditReferral(ref, u) : Promise.resolve(),
  ]);
  return { user: u, isNew };
}
function redirect(res, url, cookies) {
  if (cookies) res.setHeader('Set-Cookie', cookies);
  res.statusCode = 302;
  res.setHeader('Location', url);
  res.end();
}

export default async function handler(req, res) {
  try {
    const action = (req.query?.action) || '';
    if (action === 'health') return json(res, 200, { ok: true, backend: 'vercel-functions', database: hasBlob() ? 'vercel-blob-private' : 'not-configured', ai: hasAI() ? 'configured' : 'ai-key-not-configured', auth: 'email-password-session', google: hasGoogle() ? 'configured' : 'pending-keys', otp: hasOTP() ? 'configured' : 'pending-keys', otpGoogle: (hasGoogle() && hasOTP()) ? 'configured' : 'pending-keys', adminConfigured: !!adminEmail() });
    if (action === 'auth-config') return json(res, 200, { google: hasGoogle(), otp: hasOTP(), password: true });
    if (action === 'google-start') {
      if (!hasGoogle()) return redirect(res, '/?auth=google-pending');
      const state = crypto.randomBytes(24).toString('base64url');
      const verifier = crypto.randomBytes(32).toString('base64url');
      const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
      const stateCookie = 'sx_oauth=' + encodeURIComponent(signValue({ state, verifier, exp: Date.now() + 10 * 60e3 })) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600';
      const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: googleRedirectUri(),
        response_type: 'code', scope: 'openid email profile', state,
        code_challenge: challenge, code_challenge_method: 'S256',
        prompt: 'select_account', access_type: 'online',
      }).toString();
      return redirect(res, url, [stateCookie]);
    }
    if (action === 'google-callback') {
      const clearState = 'sx_oauth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
      try {
        if (!hasGoogle()) return redirect(res, '/?auth=google-pending', [clearState]);
        if (!hasBlob()) return redirect(res, '/?auth=error&reason=database', [clearState]);
        const q = req.query || {};
        if (q.error) return redirect(res, '/?auth=error&reason=google-denied', [clearState]);
        const cookieMatch = (req.headers.cookie || '').match(/sx_oauth=([^;]+)/);
        const saved = cookieMatch ? verifyValue(decodeURIComponent(cookieMatch[1])) : null;
        if (!saved || !q.state || saved.state !== q.state || !q.code) return redirect(res, '/?auth=error&reason=state', [clearState]);
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code: String(q.code), client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: googleRedirectUri(),
            grant_type: 'authorization_code', code_verifier: saved.verifier,
          }).toString(),
          signal: AbortSignal.timeout(15000),
        });
        const tok = await tokenRes.json().catch(() => ({}));
        if (!tokenRes.ok || !tok.access_token) return redirect(res, '/?auth=error&reason=google-token', [clearState]);
        const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { authorization: 'Bearer ' + tok.access_token }, signal: AbortSignal.timeout(15000),
        });
        const info = await infoRes.json().catch(() => ({}));
        const email = String(info.email || '').trim().toLowerCase();
        if (!infoRes.ok || !validEmail(email) || info.email_verified === false) return redirect(res, '/?auth=error&reason=google-email', [clearState]);
        const { user, isNew } = await upsertVerifiedUser(email, {
          provider: 'google', sub: String(info.sub || ''), name: s(info.name, 120), picture: s(info.picture, 500),
        });
        const needsOnboarding = isNew || !user.profile || !user.profile.track;
        return redirect(res, '/?auth=google-ok' + (needsOnboarding ? '&onboarding=1' : ''), [clearState, cookie(signSession(email))]);
      } catch { return redirect(res, '/?auth=error&reason=google-failed', [clearState]); }
    }
    if (action === 'get-settings') {
      return json(res, 200, { settings: await loadSettings(), adminConfigured: !!adminEmail() });
    }
    if (!hasBlob()) return json(res, 503, { error: 'Database not configured: connect a Vercel Blob store (BLOB_READ_WRITE_TOKEN).' });

    if (req.method === 'GET' && action === 'me') {
      const email = sessionEmail(req); if (!email) return json(res, 401, { error: 'Not logged in' });
      const u = await loadUser(email); if (!u) return json(res, 401, { error: 'Account not found' });
      return json(res, 200, { user: publicUser(u) });
    }
    if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
    const b = await readBody(req);

    if (action === 'otp-send' || action === 'otp-verify') {
      const email = String(b.email || '').trim().toLowerCase();
      if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email.' });
      if (!hasOTP()) return json(res, 503, { error: 'Email OTP setup pending: add RESEND_API_KEY + OTP_FROM_EMAIL in Vercel env, then redeploy. Email + password login works now. No fake OTP is sent.' });
      const otpPath = 'otp/' + uid(email) + '.json';
      if (action === 'otp-send') {
        const existing = await loadJsonBlob(otpPath);
        if (existing && existing.sentAt && Date.now() - existing.sentAt < 60e3) {
          return json(res, 429, { error: 'Wait 60 seconds before asking for a new code.' });
        }
        const code = String(crypto.randomInt(100000, 1000000));
        await saveJsonBlob(otpPath, { hash: hashOtp(email, code), exp: Date.now() + 10 * 60e3, attempts: 0, sentAt: Date.now() });
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.RESEND_API_KEY },
          body: JSON.stringify({
            from: process.env.OTP_FROM_EMAIL, to: [email],
            subject: code + ' is your SYLLABIXAI login code',
            text: 'Your SYLLABIXAI login code is ' + code + '. It expires in 10 minutes. If you did not ask for it, ignore this email.',
            html: '<div style="font-family:system-ui;background:#FFF0DC;padding:28px;color:#2b0a0d"><h2 style="color:#790B13;margin:0 0 8px">SYLLABIXAI login code</h2><p>Your one-time code:</p><p style="font-size:34px;font-weight:900;letter-spacing:6px;color:#790B13;margin:10px 0">' + code + '</p><p>Expires in 10 minutes. If you did not ask for it, ignore this email.</p></div>',
          }),
          signal: AbortSignal.timeout(15000),
        }).catch(() => null);
        if (!mailRes || !mailRes.ok) {
          await deleteJsonBlob(otpPath);
          const detail = mailRes ? s((await mailRes.json().catch(() => ({}))).message, 200) : '';
          return json(res, 502, { error: 'OTP email could not be sent' + (detail ? ': ' + detail : '. Check RESEND_API_KEY and OTP_FROM_EMAIL (sender must be verified in Resend).') });
        }
        return json(res, 200, { ok: true, sent: true, expiresInMinutes: 10 });
      }
      // otp-verify
      const code = String(b.code || '').replace(/\D/g, '');
      if (code.length !== 6) return json(res, 400, { error: 'Enter the 6-digit code from your email.' });
      const rec = await loadJsonBlob(otpPath);
      if (!rec) return json(res, 400, { error: 'No code pending for this email. Tap Send OTP first.' });
      if (!rec.exp || rec.exp < Date.now()) { await deleteJsonBlob(otpPath); return json(res, 400, { error: 'Code expired. Tap Send OTP for a new one.' }); }
      if ((rec.attempts || 0) >= 5) { await deleteJsonBlob(otpPath); return json(res, 429, { error: 'Too many wrong attempts. Tap Send OTP for a new code.' }); }
      if (!otpMatches(email, code, rec.hash)) {
        rec.attempts = (rec.attempts || 0) + 1;
        if (rec.attempts >= 5) await deleteJsonBlob(otpPath); else await saveJsonBlob(otpPath, rec);
        return json(res, 401, { error: 'Wrong code. ' + Math.max(0, 5 - rec.attempts) + ' attempts left.' });
      }
      await deleteJsonBlob(otpPath);
      const { user, isNew } = await upsertVerifiedUser(email, {
        provider: 'otp', profile: (b.profile && typeof b.profile === 'object') ? b.profile : undefined, ref: b.ref,
      });
      res.setHeader('Set-Cookie', cookie(signSession(email)));
      return json(res, 200, { user: publicUser(user), isNew });
    }

    if (action === 'register' || action === 'login') {
      const email = String(b.email || '').trim().toLowerCase();
      const pw = String(b.password || '');
      if (!email.includes('@') || pw.length < 6) return json(res, 400, { error: 'Enter email and password (min 6 characters).' });
      let u = await loadUser(email);
      if (action === 'register') {
        if (u) return json(res, 409, { error: 'Account exists. Login instead.' });
        u = ensureDefaults({
          email, pw: hashPw(pw), createdAt: Date.now(), profile: b.profile || {},
          notes: [], files: [], mocks: [], papers: [], cards: [], state: {},
          referrals: 0, refCode: refCodeFor(email),
        });
        u.auth = { password: { linkedAt: Date.now() } };
        await Promise.all([
          saveUser(u),
          (u.profile && Object.keys(u.profile).length) ? saveProfileBlob(email, u.profile) : Promise.resolve(),
          saveRefIndex(u.refCode, email),
          creditReferral(b.ref, u),
        ]);
      } else {
        if (!u) return json(res, 404, { error: 'No account for this email. Register first.' });
        if (!u.pw) return json(res, 401, { error: 'This account uses Google / email OTP login. Use that button above.' });
        if (!checkPw(pw, u.pw)) return json(res, 401, { error: 'Wrong password.' });
        const before = JSON.stringify(Object.keys(u).sort());
        const hadRef = !!u.refCode;
        ensureDefaults(u);
        // Login is read-only unless defaults changed — the old code did a
        // Blob write (saveRefIndex) on EVERY login, adding ~1s+.
        const writes = [];
        if (JSON.stringify(Object.keys(u).sort()) !== before) writes.push(saveUser(u));
        if (!hadRef) writes.push(saveRefIndex(u.refCode, email));
        if (writes.length) await Promise.all(writes);
      }
      res.setHeader('Set-Cookie', cookie(signSession(email)));
      return json(res, 200, { user: publicUser(u) });
    }

    const email = sessionEmail(req);
    if (!email) return json(res, 401, { error: 'Login first.' });
    let u = await loadUser(email);
    for (let i = 0; !u && i < 4; i++) { await new Promise(r => setTimeout(r, 500)); u = await loadUser(email); } // Blob eventual consistency right after register
    if (!u) return json(res, 401, { error: 'Account not found.' });
    ensureDefaults(u);

    if (action === 'clear-syllbot') { u.syllbot = []; await saveUser(u); return json(res, 200, { ok: true, user: publicUser(u) }); }
    if (action === 'logout') { res.setHeader('Set-Cookie', cookie('', 0)); return json(res, 200, { ok: true }); }
    if (action === 'delete-account') { await deleteUser(email); res.setHeader('Set-Cookie', cookie('', 0)); return json(res, 200, { ok: true }); }

    if (action === 'change-email') {
      const newEmail = String(b.newEmail || '').trim().toLowerCase();
      if (!newEmail.includes('@')) return json(res, 400, { error: 'Enter a valid new email.' });
      if (newEmail === email) return json(res, 400, { error: 'That is already your email.' });
      if (u.pw && !checkPw(String(b.password || ''), u.pw)) return json(res, 401, { error: 'Wrong password.' });
      if (await loadUser(newEmail)) return json(res, 409, { error: 'An account already exists for that email.' });
      u.email = newEmail; // refCode and file pathnames stay unchanged
      await saveUser(u);
      if (u.profile && Object.keys(u.profile).length) await saveProfileBlob(newEmail, u.profile);
      await deleteProfileBlob(email);
      await deleteUserRecord(email);
      await saveRefIndex(u.refCode, newEmail);
      res.setHeader('Set-Cookie', cookie(signSession(newEmail)));
      return json(res, 200, { user: publicUser(u) });
    }

    if (action === 'save-profile') {
      const incoming = (b.profile && typeof b.profile === 'object' && !Array.isArray(b.profile)) ? b.profile : {};
      u.profile = { ...(u.profile || {}), ...incoming };
      await Promise.all([saveProfileBlob(email, u.profile), saveUser(u)]);
      return json(res, 200, { user: publicUser(u) });
    }

    if (action === 'save-state') {
      const key = String(b.key || '');
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(key)) return json(res, 400, { error: 'Invalid state key.' });
      let size = 0;
      try { size = JSON.stringify(b.value ?? null).length; } catch { return json(res, 400, { error: 'Value is not JSON.' }); }
      if (size > 200 * 1024) return json(res, 413, { error: 'State value too large (max 200 KB).' });
      u.state[key] = b.value ?? null;
      await saveUser(u);
      return json(res, 200, { ok: true, state: u.state });
    }
    if (action === 'get-state') return json(res, 200, { state: u.state || {} });

    if (action === 'add-note') {
      const note = {
        id: Date.now() + '', title: s(b.title, 120), subject: s(b.subject || 'General', 80),
        body: s(b.body, 20000), at: Date.now(),
      };
      if (!note.body) return json(res, 400, { error: 'Note is empty.' });
      u.notes = [note, ...(u.notes || [])].slice(0, 500); await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }
    if (action === 'edit-note') {
      const note = (u.notes || []).find(n => n.id === b.id);
      if (!note) return json(res, 404, { error: 'Note not found.' });
      if (b.title !== undefined) note.title = s(b.title, 120);
      if (b.subject !== undefined) note.subject = s(b.subject || 'General', 80);
      if (b.body !== undefined) note.body = s(b.body, 20000);
      if (!note.body) return json(res, 400, { error: 'Note is empty.' });
      note.updatedAt = Date.now();
      await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }
    if (action === 'delete-note') { u.notes = (u.notes || []).filter(n => n.id !== b.id); await saveUser(u); return json(res, 200, { user: publicUser(u) }); }

    if (action === 'upload-file') {
      const name = String(b.name || 'note').replace(/[^\w.\- ]/g, '').slice(0, 90) || 'note';
      const mime = s(b.mime, 120);
      if (mime && !ALLOWED_MIME.test(mime)) return json(res, 415, { error: 'File type not supported: ' + mime });
      const data = String(b.dataBase64 || '');
      const textContent = s(b.textContent, 60000);
      if (!data && !textContent) return json(res, 400, { error: 'No file data.' });
      let pathname = null, size = textContent.length;
      if (data) {
        const buf = Buffer.from(data, 'base64');
        if (buf.length > 3.5 * 1024 * 1024) return json(res, 413, { error: 'File too large for this version (max 3.5 MB).' });
        pathname = `files/${uid(email)}/${Date.now()}-${name}`;
        await put(pathname, buf, { access: 'private', contentType: mime || 'application/octet-stream', addRandomSuffix: false });
        size = buf.length;
      }
      u.files = [{
        id: Date.now() + '', name, subject: s(b.subject || 'General', 80), mime,
        size, pathname, textContent, at: Date.now(),
      }, ...(u.files || [])].slice(0, 200);
      await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }
    if (action === 'rename-file') {
      const f = (u.files || []).find(x => x.id === b.id);
      if (!f) return json(res, 404, { error: 'File not found.' });
      if (b.name !== undefined) f.name = String(b.name || f.name).replace(/[^\w.\- ]/g, '').slice(0, 90) || f.name;
      if (b.subject !== undefined) f.subject = s(b.subject || 'General', 80);
      await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }
    if (action === 'delete-file') {
      const f = (u.files || []).find(x => x.id === b.id);
      if (!f) return json(res, 404, { error: 'File not found.' });
      await deleteBlob(f.pathname);
      u.files = (u.files || []).filter(x => x.id !== b.id);
      await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }
    if (action === 'download-file') {
      const f = (u.files || []).find(x => x.id === b.id); if (!f) return json(res, 404, { error: 'File not found.' });
      if (!f.pathname) {
        return json(res, 200, { name: f.name, mime: f.mime || 'text/plain', dataBase64: Buffer.from(f.textContent || '', 'utf8').toString('base64') });
      }
      const r = await get(f.pathname, { access: 'private' });
      const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
      return json(res, 200, { name: f.name, mime: f.mime, dataBase64: buf.toString('base64') });
    }

    if (action === 'save-mock') {
      const topics = {};
      if (b.topics && typeof b.topics === 'object') {
        for (const [topic, v] of Object.entries(b.topics).slice(0, 100)) {
          topics[s(topic, 80)] = { right: Number(v?.right) || 0, wrong: Number(v?.wrong) || 0 };
        }
      }
      u.mocks = [{
        score: Number(b.score) || 0, total: Number(b.total) || 0,
        subject: s(b.subject || 'Mixed', 80), topics, at: Date.now(),
      }, ...(u.mocks || [])].slice(0, 100);
      await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }
    if (action === 'save-paper') {
      const paper = b.paper;
      if (!paper || typeof paper !== 'object') return json(res, 400, { error: 'No paper to save.' });
      let size = 0;
      try { size = JSON.stringify(paper).length; } catch { return json(res, 400, { error: 'Paper is not JSON.' }); }
      if (size > 200 * 1024) return json(res, 413, { error: 'Paper too large (max 200 KB).' });
      const saved = { ...paper, id: paper.id || (Date.now() + ''), at: paper.at || Date.now() };
      u.papers = [saved, ...(u.papers || []).filter(p => p.id !== saved.id)].slice(0, 50);
      await saveUser(u); return json(res, 200, { user: publicUser(u), paper: saved });
    }
    if (action === 'delete-paper') {
      u.papers = (u.papers || []).filter(p => p.id !== b.id);
      await saveUser(u); return json(res, 200, { user: publicUser(u) });
    }

    if (action === 'fetch-paper') {
      const subject = s(b.subject, 120);
      if (!subject) return json(res, 400, { error: 'Enter a subject.' });
      const context = s(b.context || profileCtx(u), 200);
      const query = `${subject} ${context} previous year question paper PYQ pdf`.replace(/\s+/g, ' ').trim().slice(0, 220);
      const sources = await searchWeb(query);
      return json(res, 200, {
        sources, query,
        note: sources.length
          ? 'Real web search results. Open a source to verify it is the exact paper before trusting it.'
          : 'No sources found from web search. Nothing is fabricated — generate a labeled model paper instead.',
      });
    }

    if (action === 'admin-stats') {
      const admin = adminEmail();
      if (admin && email !== admin) return json(res, 403, { error: 'Admin only.' });
      const base = { own: ownCounts(u), checklist: launchChecklist(), settings: await loadSettings(), refCode: u.refCode, referrals: u.referrals || 0 };
      if (!admin) {
        return json(res, 200, {
          adminConfigured: false, ...base,
          note: 'ADMIN_EMAIL is not set in Vercel env, so only your own counts are shown. Set ADMIN_EMAIL to your email and redeploy for global stats and toggles.',
        });
      }
      const [users, refs, files] = await Promise.all([countBlobs('users/'), countBlobs('refs/'), countBlobs('files/')]);
      return json(res, 200, {
        adminConfigured: true, isAdmin: true, ...base,
        users: users.count, usersCapped: users.capped,
        referralCodes: refs.count, filesApprox: files.count, filesCapped: files.capped,
        note: 'Counts come from Blob listing (capped at 1000 per prefix).',
      });
    }
    if (action === 'set-toggle') {
      const key = String(b.key || '');
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(key)) return json(res, 400, { error: 'Invalid toggle key.' });
      const admin = adminEmail();
      if (admin && email !== admin) return json(res, 403, { error: 'Admin only.' });
      if (!admin) {
        u.state.toggles = { ...(u.state.toggles || {}), [key]: b.value ?? null };
        await saveUser(u);
        return json(res, 200, {
          ok: true, scope: 'own-state-only', settings: u.state.toggles,
          note: 'ADMIN_EMAIL is not set, so this toggle was saved to your own state only, not globally.',
        });
      }
      const toggles = { ...(await loadSettings()), [key]: b.value ?? null };
      await saveSettings(toggles, email);
      return json(res, 200, { ok: true, scope: 'global', settings: toggles });
    }

    if (action === 'ai') {
      const kind = b.kind || 'ask';
      const subject = s(b.subject, 120);
      const context = s(b.context, 4000);
      const ctx = [profileCtx(u), context].filter(Boolean).join(' | ');
      try {
        // ---- JSON kinds ----
        if (kind === 'cards') {
          const source = s(b.sourceText, 30000);
          const data = await aiJson(
            `${STYLE}\nMake 10-15 study cards for ${subject || 'the topic'} (${ctx}). Mix flashcards and MCQs.\n` +
            `Return ONLY a JSON array, no markdown, no explanation. Flashcard: {"q":"...","a":"detailed answer in points","topic":"..."}. ` +
            `MCQ: {"q":"...","options":["...","...","...","..."],"answerIndex":0,"topic":"...","a":"detailed explanation why the answer is correct"}.\n` +
            (source ? `Base every card only on this source text:\n${source}` : 'Base cards on the student syllabus for this subject.'),
          );
          const raw = Array.isArray(data) ? data : (data.cards || []);
          const cards = raw.filter(c => c && c.q).slice(0, 20).map(c => {
            const card = { q: s(c.q, 2000), a: s(c.a, 6000), topic: s(c.topic || subject || 'General', 80) };
            if (Array.isArray(c.options) && c.options.length >= 2) {
              card.options = c.options.slice(0, 4).map(o => s(o, 500));
              while (card.options.length < 4) card.options.push('None of these');
              card.answerIndex = Math.min(3, Math.max(0, Number(c.answerIndex) || 0));
            }
            return card;
          });
          if (!cards.length) return json(res, 502, { error: 'AI returned no cards. Please try again.' });
          u.cards = [...cards.map(c => ({ ...c, subject, at: Date.now() })), ...(u.cards || [])].slice(0, 500);
          await saveUser(u);
          return json(res, 200, { cards, user: publicUser(u) });
        }
        if (kind === 'mock-gen') {
          const count = Math.min(50, Math.max(1, Number(b.count) || 10));
          const subjects = Array.isArray(b.subjects) ? b.subjects.map(x => s(x, 80)).join(', ') : s(b.subjects || subject, 300);
          const data = await aiJson(
            `${STYLE}\nMake a mock test of exactly ${count} MCQs for: ${subjects || 'student syllabus'} (${ctx}).\n` +
            `Return ONLY JSON, no markdown: {"questions":[{"q":"...","options":["...","...","...","..."],"answerIndex":0,"subject":"...","topic":"...","explanation":"detailed explanation in points, never short"}]}. ` +
            `Every question must have exactly 4 options and one correct answer. Exam-level difficulty, syllabus topics only.`,
          );
          const questions = (Array.isArray(data) ? data : (data.questions || []))
            .filter(q => q && q.q && Array.isArray(q.options))
            .slice(0, count)
            .map(q => ({
              q: s(q.q, 3000),
              options: q.options.slice(0, 4).map(o => s(o, 600)),
              answerIndex: Math.min(3, Math.max(0, Number(q.answerIndex) || 0)),
              subject: s(q.subject || subjects, 80), topic: s(q.topic, 80),
              explanation: s(q.explanation, 8000),
            }))
            .filter(q => q.options.length === 4);
          if (!questions.length) return json(res, 502, { error: 'AI returned no questions. Please try again.' });
          return json(res, 200, { questions });
        }
        if (kind === 'paper-json') {
          const mode = b.mode === 'pyq' ? 'pyq' : 'model';
          const sourceText = s(b.sourceText, 40000);
          const data = await aiJson(
            `${STYLE}\nMake a question paper for ${subject || 'the subject'} (${ctx}).\n` +
            (sourceText
              ? 'Remake the paper faithfully from this source paper text, keeping its questions, sections and marks, and add a detailed solved answer for every question:\n' + sourceText + '\n'
              : `This is a generated model paper in ${mode === 'pyq' ? 'previous-year style' : 'model'} pattern. It is NOT an official paper and must be labeled as generated. Syllabus topics only.\n`) +
            `Return ONLY JSON, no markdown: {"title":"...","label":"...","sections":[{"name":"Section A","questions":[{"q":"...","marks":2,"answer":"detailed answer in points, sized to the marks, never short"}]}]}. ` +
            `Include a mix of 2, 5 and 10 mark questions with full detailed answers for every question.`,
          );
          const label = sourceText
            ? s(data.label || 'Remade from the source paper text you provided, with detailed answers.', 300)
            : 'SYLLABIXAI model paper — generated, not official';
          const sections = (Array.isArray(data.sections) ? data.sections : []).map(sec => ({
            name: s(sec?.name || 'Section', 120),
            questions: (Array.isArray(sec?.questions) ? sec.questions : [])
              .filter(q => q && q.q)
              .map(q => ({ q: s(q.q, 4000), marks: Number(q.marks) || 0, answer: s(q.answer, 20000) })),
          })).filter(sec => sec.questions.length);
          if (!sections.length) return json(res, 502, { error: 'AI returned an empty paper. Please try again.' });
          const paper = {
            id: Date.now() + '', title: s(data.title || (subject + ' model paper'), 200),
            label, subject, mode, sections, at: Date.now(),
          };
          u.papers = [paper, ...(u.papers || [])].slice(0, 50);
          await saveUser(u);
          return json(res, 200, { title: paper.title, label, sections, paper, user: publicUser(u) });
        }

        // ---- Text kinds ----
        let prompt = '';
        if (kind === 'ask-notes') {
          const modeGuide = {
            simple: 'Very simple words, easy points a beginner can follow, but complete.',
            '2-mark': '2-mark answer: 4-6 points, definition plus key points only.',
            '5-mark': '5-mark answer: 10-14 points with formula/example/diagram description where relevant.',
            '10-mark': '10-mark answer: 18-25 points under clear headings, full detail with examples.',
            detailed: 'Full detailed answer in points under clear headings, never short.',
          }[b.mode] || 'Full detailed answer in points under clear headings, never short.';
          const notesText = (u.notes || [])
            .map(n => `[${n.subject}${n.title ? '/' + n.title : ''}] ${n.body}`).join('\n\n').slice(0, 30000);
          const filesText = (u.files || []).filter(f => f.textContent)
            .map(f => `[${f.subject}/${f.name}] ${f.textContent}`).join('\n\n').slice(0, 30000);
          const all = [notesText, filesText].filter(Boolean).join('\n\n');
          if (!all) return json(res, 400, { error: 'Add notes first. AI answers only from your notes.' });
          prompt = `${STYLE}\nAnswer ONLY from these student notes and uploaded files. If the answer is not in them, say exactly: Not in your notes. ` +
            `Cite the source label like [Subject] or [Subject/filename] for the points you use. Do not add outside knowledge.\n` +
            `Mode: ${b.mode || 'detailed'} — ${modeGuide}\nQuestion: ${s(b.question, 2000)}\n\nNOTES AND FILES:\n${all}`;
        } else if (kind === 'syllbot') {
          const modeGuide = {
            chat: 'Answer the question fully and helpfully, detailed points under clear headings.',
            simple: 'Explain very simply, easy words, step by step, but complete — never short.',
            '5-mark': '5-mark exam answer: 10-14 points with formula/example/diagram description where relevant.',
            quiz: 'Quiz the student: ask 5 questions one topic at a time style — give all 5 questions first, then a separate Answers heading with detailed explained answers.',
            formula: 'Give the relevant formulas in points: formula with symbol signs, meaning of every symbol, units, when to use, one worked example.',
            plan: 'Make a practical study plan in points: day-wise slots, subjects, revision, mock/PYQ time, breaks, exam-date aware.',
            notes: 'Answer ONLY from the student notes/files below. If not present, say exactly: Not in your notes — then offer to answer from general knowledge if they tap another chip.',
          }[b.mode] || 'Answer fully, detailed points under clear headings.';
          const notesText = (u.notes || [])
            .map(n => `[${n.subject}${n.title ? '/' + n.title : ''}] ${n.body}`).join('\n\n').slice(0, 24000);
          const filesText = (u.files || []).filter(f => f.textContent)
            .map(f => `[${f.subject}/${f.name}] ${f.textContent}`).join('\n\n').slice(0, 24000);
          const allNotes = [notesText, filesText].filter(Boolean).join('\n\n');
          const history = (u.syllbot || []).slice(-6)
            .map(m => 'Student: ' + s(m.q, 500) + '\nSYLLBOT: ' + s(m.a, 1200)).join('\n\n');
          prompt = `${STYLE}\nYou are SYLLBOT, the friendly study chatbot inside SYLLABIXAI. Student profile: ${ctx}.\n` +
            `Mode: ${b.mode || 'chat'} — ${modeGuide}\n` +
            `SOURCE RULES (must follow exactly):\n` +
            `- First line of your reply must be exactly one of: "Source: From your notes: <subject/title or filename>" OR "Source: Outside your notes" OR "Source: From your notes: <label> + Outside your notes".\n` +
            `- If the student's notes/files below contain relevant material, use it first and label it From your notes with the exact [label] shown.\n` +
            `- General knowledge beyond the notes is allowed (except in notes mode) but must be labeled Outside your notes. Never claim outside knowledge came from the notes.\n` +
            `- If you are unsure or the topic is outside the student syllabus, say so honestly in a point. Never invent facts, years or marks.\n` +
            (history ? `Recent chat (for follow-ups):\n${history}\n\n` : '') +
            `Student question: ${s(b.question, 4000)}\n\nSTUDENT NOTES AND FILES:\n${allNotes || '(no notes saved yet)'}`;
        } else if (kind === 'doubt') {
          prompt = `${STYLE}\nSolve this doubt step by step with perfect detailed explanation in points. If an image is attached, read the question from the image first.\nDoubt: ${s(b.question, 4000) || '(see image)'}\nContext: ${ctx}`;
        } else if (kind === 'ocr') {
          prompt = `${STYLE}\nTranscribe all text from this notes image exactly, keeping symbols θ π Δ √ ∫ as signs and formulas as signs, never LaTeX. Then give a detailed points summary under the heading: Quick Points.`;
        } else if (kind === 'paper') {
          prompt = `${STYLE}\nMake a SYLLABIXAI model question paper (clearly labeled model, not official) for ${subject} (${ctx}), with sections, marks, then full detailed solved answers for every question. Syllabus topics only: ${s(b.topics, 2000) || 'student syllabus'}.`;
        } else if (kind === 'pyq-intel') {
          prompt = `${STYLE}\nPYQ intelligence for ${subject} (${ctx}). In points, cover:\n` +
            `- Papers and coverage: which previous papers/years this is based on, with years only if you actually know them\n` +
            `- Repeated questions and repeated topics, topic-wise, with years only if known\n` +
            `- Unit-wise / chapter-wise weightage in the exam\n` +
            `- Expected topics for the next exam, every such point clearly labeled PREDICTION, never a guarantee\n` +
            `- Sources and limitations of this analysis\n` +
            `Never invent exact years, exact questions or exact marks. If your coverage of this exact syllabus/board/university is limited or unsure, say clearly: coverage limited — verify with official previous papers.`;
        } else if (kind === 'pack') {
          prompt = `${STYLE}\nOne-shot chapter pack for ${subject}${b.chapter ? ' — chapter: ' + s(b.chapter, 200) : ''} (${ctx}). In points, cover:\n` +
            `- All important concepts, explained in detail, never short\n` +
            `- Every formula with real symbol signs and what each symbol means\n` +
            `- Tricks, shortcuts and common mistakes\n` +
            `- Practice questions (2, 5 and 10 mark mix) each with a full detailed answer`;
        } else if (kind === 'formula') {
          prompt = `${STYLE}\nComplete formula sheet for ${subject} (${ctx}). In points grouped by chapter/topic:\n` +
            `- Every important formula with real symbol signs (θ π Δ √ ∫ λ μ Ω ≤ ≥ x² v₀), what each symbol means, and units\n` +
            `- When to use each formula, plus tricks and common mistakes`;
        } else if (kind === 'plan') {
          prompt = `${STYLE}\nMake a practical study timetable/plan in points. Context: ${ctx}. ` +
            `Include day-wise and subject-wise slots, revision cycles, mock test days, weak-topic time, and PYQ practice. Realistic hours, breaks included, exam-date aware if a date is in the context.`;
        } else if (kind === 'drill') {
          const weak = {};
          for (const m of (u.mocks || []).slice(0, 10)) {
            for (const [topic, v] of Object.entries(m.topics || {})) {
              weak[topic] = (weak[topic] || 0) + (Number(v?.wrong) || 0);
            }
          }
          const weakTopics = s(b.weakTopics, 1000) ||
            Object.entries(weak).sort((a, b2) => b2[1] - a[1]).slice(0, 8).map(([t]) => t).join(', ');
          prompt = `${STYLE}\nULTRA DRILL: rapid quick points + 5 quick quiz questions with detailed answers, weak topics first.\n` +
            `Profile: ${ctx}. Weak topics: ${weakTopics || 'not known yet'}. ` +
            `Recent mocks: ${JSON.stringify((u.mocks || []).slice(0, 5))}. ` +
            `Notes subjects: ${(u.notes || []).map(n => n.subject).join(', ')}. ` +
            `PYQ / extra context: ${s(b.pyqContext, 3000) || context || 'none'}`;
        } else {
          prompt = `${STYLE}\nContext: ${ctx}\n${s(b.question, 4000)}`;
        }
        const text = cleanAI(await aiText(prompt, b.imageBase64, b.imageMime));
        if (kind === 'syllbot') {
          const clientHist = Array.isArray(b.history) ? b.history.filter(m => m && m.q && m.a).map(m => ({ q: s(m.q, 4000), a: s(m.a, 20000), mode: s(m.mode || 'chat', 30), at: Number(m.at) || 0 })) : [];
          const merged = [...clientHist, ...(u.syllbot || [])];
          const seen = new Set(); const dedup = [];
          for (const m of merged) { const k = m.q + '|' + String(m.a).slice(0, 80); if (!seen.has(k)) { seen.add(k); dedup.push(m); } }
          u.syllbot = [...dedup, { q: s(b.question, 4000), a: text.slice(0, 20000), mode: s(b.mode || 'chat', 30), at: Date.now() }].slice(-100);
          await saveUser(u);
          return json(res, 200, { text, user: publicUser(u) });
        }
        if (kind === 'paper') {
          u.papers = [{ id: Date.now() + '', subject, text: text.slice(0, 60000), at: Date.now() }, ...(u.papers || [])].slice(0, 50);
          await saveUser(u);
        }
        return json(res, 200, { text });
      } catch (e) {
        if (e.code === 'AI_NOT_CONFIGURED') return json(res, 503, { error: 'AI key not configured yet. Add GEMINI_API_KEY (free from Google AI Studio) in Vercel project Environment Variables, then redeploy. No fake AI is shown.' });
        if (e.code === 'AI_BAD_JSON') return json(res, 502, { error: 'AI could not format that answer. Please tap again.' });
        if (e.code === 'AI_BUSY') return json(res, 502, { error: e.message });
        console.error('[ai] unexpected:', e);
        return json(res, 502, { error: 'AI is busy right now. Please tap again in a minute — your work is saved.' });
      }
    }
    return json(res, 400, { error: 'Unknown action' });
  } catch (e) { return json(res, 500, { error: e.message || 'Server error' }); }
}

// Real web search via DuckDuckGo lite/html. Returns [] honestly on failure.
async function searchWeb(query) {
  const urls = [
    'https://lite.duckduckgo.com/lite/?q=' + encodeURIComponent(query),
    'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(query),
  ];
  for (const url of urls) {
    try {
      const r = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; SYLLABIXAI/1.0)', accept: 'text/html' },
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) continue;
      const html = await r.text();
      const sources = parseSearchResults(html);
      if (sources.length) return sources;
    } catch {}
  }
  return [];
}
function parseSearchResults(html) {
  const out = [];
  const seen = new Set();
  const decode = (t) => t
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
  const re = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) && out.length < 10) {
    let href = decode(m[1]);
    const title = decode(m[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    const uddg = href.match(/[?&]uddg=([^&]+)/);
    if (uddg) { try { href = decodeURIComponent(uddg[1]); } catch { continue; } }
    if (href.startsWith('//')) href = 'https:' + href;
    if (!/^https?:\/\//i.test(href)) continue;
    if (/duckduckgo\.com/i.test(href)) continue;
    if (!title || title.length < 4) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    out.push({ title: title.slice(0, 200), url: href });
  }
  return out;
}
