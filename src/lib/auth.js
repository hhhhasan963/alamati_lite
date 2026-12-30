import { SUPABASE_URL, SUPABASE_KEY } from '../data/config.js';
import { AuthError, OfflineError, isNetworkFailure } from './errors.js';

export { AuthError };

// جلسة يصدرها الخادم لكل تثبيت: مجهولة (زائر) افتراضياً، أو حساب بريد اختياري. تُخزَّن محلياً وتتجدد تلقائياً.
// الربط بالطالب يعتمد على رمز الجهاز لا على الجلسة، فتبديل الجلسة لا يفقد الطالب.
const KEY = 'alamati-lite.session.v1';
const ID_KEY = 'alamati-lite.identity.v1'; // وقت آخر إصدار لهوية مجهولة جديدة
const HOUR = 3600 * 1000;
const TIMEOUT_MS = 15000;
let cache = null;
let inflight = null;

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
};
const save = (s) => {
  cache = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
};
const clear = () => {
  cache = null;
  try {
    localStorage.removeItem(KEY);
  } catch {}
};

// رمز الخطأ من رد Supabase Auth
function toError(status, j) {
  const ec = typeof j?.error_code === 'string' ? j.error_code : '';
  let code = 'failed';
  if (status === 429 || ec.includes('rate_limit')) code = 'rate_limited';
  else if (ec === 'anonymous_provider_disabled') code = 'anonymous_disabled';
  else if (ec === 'email_exists' || ec === 'user_already_exists') code = 'email_exists';
  else if (ec === 'otp_expired' || ec === 'otp_invalid' || ec === 'invalid_credentials') code = 'otp_expired';
  else if (ec === 'otp_disabled' || ec === 'user_not_found' || ec === 'signup_disabled') code = 'no_account';
  else if (ec === 'validation_failed' || ec === 'email_address_invalid') code = 'invalid_email';
  else if (status === 422 && !ec) code = 'anonymous_disabled';
  return new AuthError(code, status);
}

// طلب إلى Supabase Auth بمهلة 15 ثانية. فشل الشبكة يصبح OfflineError (لا خطأ عاماً)
async function req(method, path, body, token) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new OfflineError();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
      method,
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      signal: abort.signal,
    });
  } catch (e) {
    if (isNetworkFailure(e)) throw new OfflineError();
    throw e;
  } finally {
    clearTimeout(timer);
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw toError(res.status, j);
  return j;
}

const toSession = (j) => ({
  access: j.access_token,
  refresh: j.refresh_token,
  exp: j.expires_at ? j.expires_at * 1000 : Date.now() + (j.expires_in ?? 3600) * 1000,
  email: j.user?.email || null,
  anon: j.user ? j.user.is_anonymous === true : undefined,
});

// هوية مجهولة جديدة. بعد رفض جلسة سابقة: واحدة كل ساعة على الأكثر (كل حساب يُحتسب نشطاً شهرياً)
async function fresh(hadSession) {
  if (hadSession) {
    let last = 0;
    try {
      last = Number(localStorage.getItem(ID_KEY) || 0);
    } catch {}
    if (Date.now() - last < HOUR) throw new AuthError('failed');
  }
  const s = toSession(await req('POST', 'signup', {}));
  save(s);
  try {
    localStorage.setItem(ID_KEY, String(Date.now()));
  } catch {}
  return s.access;
}

async function obtain(renew) {
  const s = cache ?? load();
  if (!renew && s && s.exp - Date.now() > 60000) {
    cache = s;
    return s.access;
  }
  if (s?.refresh) {
    try {
      const n = toSession(await req('POST', 'token?grant_type=refresh_token', { refresh_token: s.refresh }));
      save(n);
      return n.access;
    } catch (e) {
      // انقطاع أو ازدحام أو خطأ خادم: لا نُصدر هوية جديدة. فقط الرفض الصريح للجلسة (400/401/403) يسمح بذلك
      if (!(e instanceof AuthError) || ![400, 401, 403].includes(e.status)) throw e;
    }
  }
  const token = await fresh(!!s);
  if (s?.email) window.dispatchEvent(new Event('alamati:signedout')); // رُفضت جلسة البريد وصار زائراً
  return token;
}

// توكن صالح: الحالي، أو بعد تجديده. renew=true بعد 401 من الخادم: يجدد حتى لو لم ينتهِ.
export function getToken(renew = false) {
  inflight ??= obtain(renew).finally(() => {
    inflight = null;
  });
  return inflight;
}

// حالة الحساب الحالي من التخزين المحلي (بلا شبكة)
export function sessionInfo() {
  const s = cache ?? load();
  if (!s) return { email: null, anonymous: true };
  return { email: s.email || null, anonymous: s.anon === false ? false : !s.email };
}

// ---- حساب البريد الاختياري ----

// ربط بريد بحسابك الحالي (زائر ← حساب دائم بالمعرّف نفسه). يُرسل رمزاً إلى البريد
export async function startEmailLink(email) {
  const token = await getToken();
  await req('PUT', 'user', { email }, token);
}
export async function verifyEmailLink(email, code) {
  let j;
  try {
    j = await req('POST', 'verify', { type: 'email_change', email, token: code });
  } catch (e) {
    if (!(e instanceof AuthError) || e.code !== 'otp_expired') throw e;
    j = await req('POST', 'verify', { type: 'email', email, token: code });
  }
  const s = toSession(j);
  s.email ||= email;
  s.anon = false;
  save(s);
  return s;
}

// الدخول بحساب بريد موجود (جهاز جديد): لا ينشئ حساباً جديداً
export async function startEmailLogin(email) {
  await req('POST', 'otp', { email, create_user: false });
}
export async function verifyEmailLogin(email, code) {
  const s = toSession(await req('POST', 'verify', { type: 'email', email, token: code }));
  s.email ||= email;
  s.anon = false;
  save(s);
  return s;
}

// الخروج من حساب البريد: جلسة زائر جديدة عند أول طلب (لا يمس ربط الجهاز بالطالب)
export async function newGuestSession() {
  const s = cache ?? load();
  if (s?.access) {
    try {
      await req('POST', 'logout?scope=local', {}, s.access);
    } catch {}
  }
  clear();
}
