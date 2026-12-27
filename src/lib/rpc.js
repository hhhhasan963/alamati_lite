import { SUPABASE_URL, SUPABASE_KEY } from '../data/config.js';
import { getToken } from './auth.js';
import { OfflineError, isNetworkFailure } from './errors.js';
import { loadDeviceCode } from './deviceLock.js';
import { versionCode } from './versionCode.js';

export { OfflineError };

let device = null;
export const getDevice = () => (device ??= loadDeviceCode().then((d) => d.code));

// قيود الخادم: wait (انتظار) | captcha_required | blocked_version
export class LimitError extends Error {
  constructor(status, data = {}) {
    super(status);
    this.name = 'LimitError';
    this.status = status;
    this.retryAfter = data.retry_after ?? 0;
  }
}

const offlineNow = () => typeof navigator !== 'undefined' && navigator.onLine === false;

async function send(url, headers, body) {
  if (offlineNow()) throw new OfflineError();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  try {
    return await fetch(url, { method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: abort.signal });
  } catch (e) {
    if (isNetworkFailure(e)) throw new OfflineError();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// الجلسة تحتاج الشبكة أحياناً (تجديد أو حساب جديد): انقطاعها يعني «لا اتصال» لا خطأً عاماً.
// renew=true بعد 401: تجديد الجلسة (لا هوية جديدة إلا عند رفض صريح للتجديد)
async function session(renew = false) {
  if (offlineNow()) throw new OfflineError();
  try {
    return await getToken(renew);
  } catch (e) {
    if (isNetworkFailure(e)) throw new OfflineError();
    throw e;
  }
}

// دالة عامة بلا أسرار (فحص الإصدار)
export async function rpc(name, params = {}) {
  const res = await send(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {}, params);
  if (!res.ok) throw new Error('server ' + res.status);
  return res.json();
}

// استدعاء مباشر لدالة في قاعدة البيانات بجلسة المستخدم: تحديث العلامات والربط المعروف وحساب البريد.
// opts.plain: بلا وسيطي الجهاز والإصدار (دوال لا تأخذهما)
export async function direct(fn, args = {}, opts = {}) {
  const url = `${SUPABASE_URL}/rest/v1/rpc/${fn}`;
  const body = opts.plain ? args : { p_device: await getDevice(), p_ver: versionCode(), ...args };
  let res = await send(url, { Authorization: `Bearer ${await session()}` }, body);
  if (res.status === 401) res = await send(url, { Authorization: `Bearer ${await session(true)}` }, body); // 403 لا يُعاد: طلب بلا جلسة صالحة
  if (!res.ok) throw new Error('server ' + res.status);
  const r = await res.json();
  if (r.status === 'wait' || r.status === 'blocked_version') throw new LimitError(r.status, r);
  return r;
}

// تجديد الجلسة الحالية دون هوية جديدة (بعد تغيّر حالة الحساب مثلاً)
export const renewSession = () => session(true);

// البوابة: Edge Function باسم api للمستخدم الجديد (بحث وربط وتحقق). action=catalog لا تحتاج جلسة
export async function call(action, params = {}) {
  const base = { action, ver: versionCode(), ...params };
  const url = `${SUPABASE_URL}/functions/v1/api`;
  if (action === 'catalog') {
    const r = await send(url, {}, base);
    if (!r.ok) throw new Error('server ' + r.status);
    return r.json();
  }
  base.device = await getDevice();
  let res = await send(url, { Authorization: `Bearer ${await session()}` }, base);
  if (res.status === 401) res = await send(url, { Authorization: `Bearer ${await session(true)}` }, base);
  if (!res.ok) throw new Error('server ' + res.status);
  const r = await res.json();
  if (r.status === 'wait' || r.status === 'captcha_required' || r.status === 'blocked_version') throw new LimitError(r.status, r);
  return r;
}
