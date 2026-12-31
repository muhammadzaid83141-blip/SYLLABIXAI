import crypto from 'node:crypto';

// @vercel/blob is imported lazily: production storage is Upstash Redis
// (see below) after the Blob store was suspended for Hobby quota
// (2026-12-30 — every login/register write failed with
// "Vercel Blob: This store has been suspended."). Blob stays as a
// read/write fallback only when Redis env vars are absent.
let blobMod = null;
async function blob() {
  if (!blobMod) blobMod = await import('@vercel/blob');
  return blobMod;
}

export const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
export const redisUrl = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
export const redisToken = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
export const hasRedis = () => !!(redisUrl() && redisToken());
export const hasStorage = () => hasRedis() || hasBlob();
export const storageMode = () => (hasRedis() ? 'upstash-redis' : hasBlob() ? 'vercel-blob-private' : 'not-configured');
export const hasAI = () => !!(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
export const hasGoogle = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const hasOTP = () => !!(process.env.RESEND_API_KEY && process.env.OTP_FROM_EMAIL);
export const googleRedirectUri = () => process.env.GOOGLE_REDIRECT_URI || 'https://syllabixai.vercel.app/api/app?action=google-callback';
export const uid = (email) => crypto.createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex').slice(0, 32);
const secret = () => process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN || 'dev-only-change-me';

// Short referral code derived from the user id (deterministic per email).
export const refCodeFor = (email) => 'SX' + uid(email).slice(0, 8).toUpperCase();

export function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
}
export function checkPw(pw, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, h] = stored.split(':');
  const calc = crypto.scryptSync(String(pw), salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(calc));
}
export function signSession(email) {
  const payload = Buffer.from(JSON.stringify({ e: email, exp: Date.now() + 30 * 864e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}
export function sessionEmail(req) {
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/sx_session=([^;]+)/);
  if (!m) return null;
  const [payload, sig] = decodeURIComponent(m[1]).split('.');
  if (!payload || !sig) return null;
  const expect = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try { const d = JSON.parse(Buffer.from(payload, 'base64url').toString()); return d.exp > Date.now() ? d.e : null; } catch { return null; }
}
export const cookie = (val, maxAge = 30 * 86400) =>
  `sx_session=${encodeURIComponent(val)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// ---- Redis (Upstash REST) record storage ----
// Every record is one string key sx:rec:<pathname>, value AES-256-GCM
// encrypted with a server-only secret, so the database only ever holds
// ciphertext (emails/password hashes/notes are never plain in Redis).
// sx:keys is a set index of pathnames for admin counts.
const encKey = () => {
  const s = process.env.KV_ENCRYPTION_KEY || process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN;
  return s ? crypto.createHash('sha256').update(String(s)).digest() : null;
};
function encodeVal(obj) {
  const plain = JSON.stringify(obj);
  const key = encKey();
  if (!key) return 'j.' + Buffer.from(plain).toString('base64url');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return 'e.' + Buffer.concat([iv, cipher.getAuthTag(), ct]).toString('base64url');
}
function decodeVal(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    if (raw.startsWith('j.')) return JSON.parse(Buffer.from(raw.slice(2), 'base64url').toString('utf8'));
    if (!raw.startsWith('e.')) return null;
    const buf = Buffer.from(raw.slice(2), 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', encKey(), buf.subarray(0, 12));
    decipher.setAuthTag(buf.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8'));
  } catch { return null; }
}
async function redisCmd(...args) {
  const r = await fetch(redisUrl(), {
    method: 'POST',
    headers: { authorization: 'Bearer ' + redisToken(), 'content-type': 'application/json' },
    body: JSON.stringify(args.map(String)),
    signal: AbortSignal.timeout(10000),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error('Redis error: ' + String(d.error || r.status).slice(0, 200));
  return d.result;
}
async function redisPipeline(cmds) {
  const r = await fetch(redisUrl().replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + redisToken(), 'content-type': 'application/json' },
    body: JSON.stringify(cmds.map(c => c.map(String))),
    signal: AbortSignal.timeout(15000),
  });
  const d = await r.json().catch(() => []);
  if (!r.ok || !Array.isArray(d)) throw new Error('Redis pipeline error: ' + r.status);
  const bad = d.find(x => x && x.error);
  if (bad) throw new Error('Redis error: ' + String(bad.error).slice(0, 200));
  return d.map(x => x.result);
}
const recKey = (pathname) => 'sx:rec:' + pathname;
async function redisGetJson(pathname) {
  return decodeVal(await redisCmd('GET', recKey(pathname)));
}
async function redisSetJson(pathname, obj) {
  await redisPipeline([
    ['SET', recKey(pathname), encodeVal(obj)],
    ['SADD', 'sx:keys', pathname],
  ]);
}
async function redisDel(pathname) {
  await redisPipeline([
    ['DEL', recKey(pathname)],
    ['SREM', 'sx:keys', pathname],
  ]);
}

// Generic record read/write/delete: Redis first, Blob fallback.
async function readRecord(pathname) {
  if (hasRedis()) {
    try { return await redisGetJson(pathname); } catch { return null; }
  }
  if (!hasBlob()) return null;
  try {
    const { get } = await blob();
    const r = await get(pathname, { access: 'private', useCache: false });
    if (!r || !r.stream) return null;
    return JSON.parse(await new Response(r.stream).text());
  } catch { return null; }
}
async function writeRecord(pathname, obj) {
  if (hasRedis()) return redisSetJson(pathname, obj);
  const { put } = await blob();
  await put(pathname, JSON.stringify(obj), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
  });
}
async function deleteRecord(pathname) {
  if (!pathname) return;
  try {
    if (hasRedis()) { await redisDel(pathname); return; }
    const { del } = await blob();
    await del(pathname);
  } catch {}
}

// Binary note files: chunked base64 records in Redis (700 KB chunks stay
// well under REST request limits), Blob fallback when Redis is absent.
export async function saveFileData(pathname, buf, mime) {
  if (!hasRedis()) {
    const { put } = await blob();
    await put(pathname, buf, { access: 'private', contentType: mime || 'application/octet-stream', addRandomSuffix: false });
    return;
  }
  const b64 = buf.toString('base64');
  const CHUNK = 700 * 1024;
  const chunks = Math.max(1, Math.ceil(b64.length / CHUNK));
  const cmds = [['SET', recKey(pathname), encodeVal({ __file: true, mime: mime || '', chunks, size: buf.length })],
    ['SADD', 'sx:keys', pathname]];
  for (let i = 0; i < chunks; i++) {
    cmds.push(['SET', recKey(pathname) + '#' + i, encodeVal({ d: b64.slice(i * CHUNK, (i + 1) * CHUNK) })]);
  }
  await redisPipeline(cmds);
}
export async function loadFileData(pathname) {
  if (!hasRedis()) {
    const { get } = await blob();
    const r = await get(pathname, { access: 'private' });
    if (!r || !r.stream) return null;
    return Buffer.from(await new Response(r.stream).arrayBuffer());
  }
  const meta = await redisGetJson(pathname);
  if (!meta || !meta.__file) return null;
  const parts = [];
  for (let i = 0; i < meta.chunks; i++) {
    const c = await redisGetJson(pathname + '#' + i);
    if (!c || typeof c.d !== 'string') return null;
    parts.push(c.d);
  }
  return Buffer.from(parts.join(''), 'base64');
}
export async function deleteFileData(pathname) {
  if (!pathname) return;
  if (hasRedis()) {
    try {
      const meta = await redisGetJson(pathname).catch(() => null);
      const cmds = [['DEL', recKey(pathname)], ['SREM', 'sx:keys', pathname]];
      if (meta && meta.__file) for (let i = 0; i < meta.chunks; i++) cmds.push(['DEL', recKey(pathname) + '#' + i]);
      await redisPipeline(cmds);
    } catch {}
    return;
  }
  await deleteRecord(pathname);
}

const userPath = (email) => `users/${uid(email)}.json`;
// Profile lives in its OWN blob. The user record is rewritten whole by many
// actions (state, notes, AI saves); a concurrent/stale whole-record save used
// to clobber a just-saved onboarding profile (track/cycle lost -> PYQ showed
// "Complete onboarding first" after saving). Separate blob = profile can only
// be changed by an explicit profile save.
const profilePath = (email) => `profiles/${uid(email)}.json`;
const readJsonBlob = readRecord;
// Warm-instance micro-cache: repeated me/login calls on the same function
// instance skip two Blob round-trips. 3s TTL + invalidated on every write,
// so it can never resurrect a stale profile (profile blob still wins).
const userCache = new Map();
const clone = (v) => JSON.parse(JSON.stringify(v));
export async function loadUser(email) {
  if (!hasStorage()) return null;
  const hit = userCache.get(email);
  if (hit && Date.now() - hit.at < 3000) return clone(hit.u);
  const [u, prof] = await Promise.all([readJsonBlob(userPath(email)), readJsonBlob(profilePath(email))]);
  if (!u) return null;
  if (prof && typeof prof === 'object') u.profile = { ...(u.profile || {}), ...prof };
  if (userCache.size > 200) userCache.clear();
  userCache.set(email, { at: Date.now(), u: clone(u) });
  return u;
}
export async function saveUser(user) {
  userCache.delete(user.email);
  // Deliberately does NOT write the profile blob (see above).
  await writeRecord(userPath(user.email), user);
}
export async function saveProfileBlob(email, profile) {
  userCache.delete(email);
  await writeRecord(profilePath(email), profile || {});
}
export async function deleteProfileBlob(email) {
  await deleteRecord(profilePath(email));
}
// Delete only the user record blob (files stay) — used by change-email.
export async function deleteUserRecord(email) {
  userCache.delete(email);
  await deleteRecord(userPath(email));
  userCache.delete(email);
}
export async function deleteUser(email) {
  userCache.delete(email);
  const u = await loadUser(email);
  if (u?.files) for (const f of u.files) { if (f.pathname) await deleteFileData(f.pathname); }
  if (u?.refCode) await deleteRecord(`refs/${u.refCode}.json`);
  await deleteProfileBlob(email);
  await deleteUserRecord(email);
  userCache.delete(email);
}
export async function deleteBlob(pathname) {
  await deleteFileData(pathname);
}

// Fill in fields added after launch so old accounts keep working.
export function ensureDefaults(u) {
  if (!u || typeof u !== 'object') return u;
  u.profile = u.profile || {};
  u.notes = Array.isArray(u.notes) ? u.notes : [];
  u.files = Array.isArray(u.files) ? u.files : [];
  u.mocks = Array.isArray(u.mocks) ? u.mocks : [];
  u.papers = Array.isArray(u.papers) ? u.papers : [];
  u.cards = Array.isArray(u.cards) ? u.cards : [];
  u.syllbot = Array.isArray(u.syllbot) ? u.syllbot : [];
  u.state = (u.state && typeof u.state === 'object' && !Array.isArray(u.state)) ? u.state : {};
  u.referrals = Number(u.referrals) || 0;
  if (!u.refCode && u.email) u.refCode = refCodeFor(u.email);
  return u;
}

export function publicUser(u) {
  if (!u) return null;
  const copy = ensureDefaults({ ...u });
  const { pw, auth, ...rest } = copy;
  rest.authMethods = [...new Set([...(pw ? ['password'] : []), ...Object.keys(auth || {})])];
  // Extracted file text can be 60k chars per file — keep responses light.
  // The server still uses it for ask-notes; the client gets hasText/textLength.
  rest.files = (rest.files || []).map((f) => {
    const { textContent, ...fr } = f || {};
    return { ...fr, hasText: !!textContent, textLength: textContent ? textContent.length : 0 };
  });
  return rest;
}
export function json(res, code, obj) { res.status(code).json(obj); }
export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = []; for await (const c of req) chunks.push(c);
  const t = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(t || '{}'); } catch { return {}; }
}

// ---- Generic private JSON blobs (OTP records etc.) ----
export async function loadJsonBlob(pathname) {
  if (!hasStorage()) return null;
  return readRecord(pathname);
}
export async function saveJsonBlob(pathname, obj) {
  await writeRecord(pathname, obj);
}
export async function deleteJsonBlob(pathname) { await deleteRecord(pathname); }

// Signed short-lived value (OAuth state cookie): base64url(json).hmac
export function signValue(obj) {
  const payload = Buffer.from(JSON.stringify(obj)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}
export function verifyValue(val) {
  const [payload, sig] = String(val || '').split('.');
  if (!payload || !sig) return null;
  const expect = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try { const d = JSON.parse(Buffer.from(payload, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
}
export const hashOtp = (email, code) =>
  crypto.createHmac('sha256', secret()).update(String(email).trim().toLowerCase() + ':' + String(code)).digest('hex');
export function otpMatches(email, code, storedHash) {
  const calc = hashOtp(email, code);
  return !!storedHash && calc.length === storedHash.length &&
    crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(storedHash));
}

// ---- Referral index: refs/<code>.json -> { email } ----
export async function saveRefIndex(code, email) {
  if (!code || !email || !hasStorage()) return;
  try { await writeRecord(`refs/${code}.json`, { email }); } catch {}
}
export async function loadRefEmail(code) {
  if (!code || !hasStorage()) return null;
  const d = await readRecord(`refs/${code}.json`);
  return (d && d.email) || null;
}

// ---- Global settings / feature toggles: settings.json ----
export async function loadSettings() {
  if (!hasStorage()) return {};
  const d = await readRecord('settings.json');
  return (d && typeof d === 'object') ? (d.toggles || {}) : {};
}
export async function saveSettings(toggles, updatedBy) {
  await writeRecord('settings.json', { toggles, updatedAt: Date.now(), updatedBy: updatedBy || '' });
}

// Count records under a prefix (admin stats).
export async function countBlobs(prefix) {
  try {
    if (hasRedis()) {
      const members = await redisCmd('SMEMBERS', 'sx:keys');
      const all = Array.isArray(members) ? members : [];
      return { count: all.filter(k => String(k).startsWith(prefix)).length, capped: false };
    }
    const { list } = await blob();
    const r = await list({ prefix, limit: 1000 });
    return { count: (r.blobs || []).length, capped: !!r.hasMore };
  } catch { return { count: 0, capped: false }; }
}

// ---- AI answer style: points, detailed, real symbols, never LaTeX ----
export const STYLE = [
  'Answer in clear points with perfect spacing and lining, one point per line, short headings where useful.',
  'Detailed explanation, never short, never one-line, never a paragraph wall. Size the answer to the marks asked, but always complete.',
  'Use actual symbol signs in formulas: θ π Δ √ ∫ λ μ Ω ≤ ≥ × ÷ ± ∞ ≈ ≠ →, superscripts like x² and subscripts like v₀, a₁, H₂O.',
  'NEVER use LaTeX: no \\sin, \\theta, \\frac, \\sqrt, no $...$ maths delimiters, no curly-brace formulas.',
  'Never write symbol names as words in formulas (write θ not theta, π not pi, Δ not delta, √ not sqrt).',
  'Write trig plainly: sin θ, cos θ, tan θ. Write fractions plainly like (a + b) / c.',
].join(' ');

// Post-process AI text: strip any LaTeX the model still emits into unicode signs.
const LATEX_MAP = [
  [/\\theta/g, 'θ'], [/\\Theta/g, 'Θ'], [/\\pi/g, 'π'], [/\\Delta/g, 'Δ'], [/\\delta/g, 'δ'],
  [/\\int/g, '∫'], [/\\lambda/g, 'λ'], [/\\mu/g, 'μ'], [/\\Omega/g, 'Ω'], [/\\omega/g, 'ω'],
  [/\\alpha/g, 'α'], [/\\beta/g, 'β'], [/\\gamma/g, 'γ'], [/\\phi/g, 'φ'], [/\\rho/g, 'ρ'],
  [/\\sigma/g, 'σ'], [/\\epsilon/g, 'ε'], [/\\infty/g, '∞'], [/\\le(?:q)?\b/g, '≤'],
  [/\\ge(?:q)?\b/g, '≥'], [/\\neq?\b/g, '≠'], [/\\approx/g, '≈'], [/\\times/g, '×'],
  [/\\div/g, '÷'], [/\\pm/g, '±'], [/\\cdot/g, '·'], [/\\rightarrow/g, '→'], [/\\to\b/g, '→'],
  [/\\sin/g, 'sin'], [/\\cos/g, 'cos'], [/\\tan/g, 'tan'], [/\\log/g, 'log'], [/\\ln/g, 'ln'],
  [/\\lim/g, 'lim'], [/\\degree/g, '°'], [/\\%/g, '%'],
];
export function cleanAI(text) {
  let t = String(text || '');
  // \frac{a}{b} / \dfrac{a}{b} -> (a) / (b)  (repeat for nesting)
  for (let i = 0; i < 5; i++) {
    const next = t.replace(/\\d?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1) / ($2)');
    if (next === t) break; t = next;
  }
  t = t.replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
  t = t.replace(/\\sqrt/g, '√');
  t = t.replace(/\\(?:text|mathrm|mathbf|mathit|textbf|textit)\s*\{([^{}]*)\}/g, '$1');
  for (const [re, rep] of LATEX_MAP) t = t.replace(re, rep);
  t = t.replace(/\\[a-zA-Z]+/g, (m) => m.slice(1)); // any leftover \command -> plain word
  t = t.replace(/\$/g, '');                          // maths delimiters
  t = t.replace(/[{}]/g, '');                        // leftover braces
  t = t.replace(/\\(?=[\s.,;:)\]])/g, '');          // stray backslashes
  t = t.replace(/\b(sin|cos|tan|log|ln|lim)\s*(?=[θπ(])/g, '$1 '); // sinθ -> sin θ (never split sine/cosine/limit)
  t = t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return t.trim();
}
// Apply cleanAI to every string inside a parsed JSON value (keys untouched).
export function deepClean(value) {
  if (typeof value === 'string') return cleanAI(value);
  if (Array.isArray(value)) return value.map(deepClean);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = deepClean(v);
    return out;
  }
  return value;
}
// Parse JSON from AI output: strip code fences, extract the outermost
// object/array, repair trailing commas. Returns null if unparseable.
export function parseAIJson(text) {
  let t = String(text || '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const starts = [t.indexOf('{'), t.indexOf('[')].filter((i) => i >= 0);
  if (!starts.length) return null;
  const start = Math.min(...starts);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (end <= start) return null;
  const slice = t.slice(start, end + 1);
  for (const candidate of [slice, slice.replace(/,\s*([}\]])/g, '$1')]) {
    try { return JSON.parse(candidate); } catch {}
  }
  return null;
}

export async function aiText(prompt, imageBase64, imageMime, opts = {}) {
  const finish = (text) => (opts.raw ? String(text || '') : cleanAI(text));
  if (process.env.GEMINI_API_KEY) {
    const parts = [{ text: prompt }];
    if (imageBase64) parts.push({ inline_data: { mime_type: imageMime || 'image/jpeg', data: imageBase64 } });
    // Current models only — retired gemini-1.x/2.x (incl. 2.0/2.5-flash) are
    // rejected by the provider for new keys, so never try them, even if an
    // old GEMINI_MODEL env var still names one. Provider-recommended
    // gemini-3.5-flash-lite first, then larger/newer fallbacks.
    const envModel = String(process.env.GEMINI_MODEL || '').replace(/^models\//, '').trim();
    const usable = (m) => m && !/^gemini-[12]\./.test(m);
    const models = [...new Set([envModel, 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash'].filter(usable))];
    const deadline = Date.now() + 55000; // stay inside the function time limit
    let lastErr = 'Gemini error';
    for (const model of models) {
      const remaining = deadline - Date.now();
      if (remaining < 4000) break;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] }),
        signal: AbortSignal.timeout(Math.min(45000, remaining)),
      }).catch(e=>({ok:false,json:async()=>({error:{message:'Model '+model+' timed out: '+e.message}})}));
      const d = await r.json().catch(() => ({}));
      if (r.ok) {
        const text = d.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        if (text.trim()) return finish(text);
        lastErr = 'Model ' + model + ' returned empty text';
      } else {
        lastErr = d?.error?.message || 'Gemini error';
      }
      // Model-not-found / retired / high-demand / timeout: try next model.
      console.error('[ai] model failed, trying next:', model, '-', String(lastErr).slice(0, 300));
    }
    console.error('[ai] all models failed:', models.join(','), '-', String(lastErr).slice(0, 300));
    const busy = new Error('AI is busy right now. Please tap again in a minute — your work is saved.');
    busy.code = 'AI_BUSY';
    throw busy;
  }
  if (process.env.OPENAI_API_KEY) {
    const content = [{ type: 'text', text: prompt }];
    if (imageBase64) content.push({ type: 'image_url', image_url: { url: `data:${imageMime || 'image/jpeg'};base64,${imageBase64}` } });
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages: [{ role: 'user', content }] }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('[ai] openai failed:', String(d?.error?.message || r.status).slice(0, 300));
      const busy = new Error('AI is busy right now. Please tap again in a minute — your work is saved.');
      busy.code = 'AI_BUSY';
      throw busy;
    }
    return finish(d.choices?.[0]?.message?.content || '');
  }
  const e = new Error('AI key not configured'); e.code = 'AI_NOT_CONFIGURED'; throw e;
}
