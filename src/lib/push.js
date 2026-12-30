import { Capacitor } from '@capacitor/core';
import { direct } from './rpc.js';

// إشعارات العلامات (FCM عبر @capacitor/push-notifications). تعمل فقط على أندرويد ومع بناء فيه ملف Firebase (VITE_PUSH=1).
const KEY = 'alamati-lite.push.v1';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export const pushSupported = () => import.meta.env.VITE_PUSH === '1' && Capacitor.isNativePlatform();

// مهم: كائن الإضافة في Capacitor «thenable» (أي خاصية عليه تبدو دالة، ومنها then)، فإرجاعه مباشرة من دالة async أو الانتظار عليه
// يعلّق للأبد. لذلك نغلّفه دائماً في كائن عادي { p } ولا نُرجعه ولا نعمل await عليه أبداً.
let H = null;
const plugin = async () => (H ??= { p: (await import('@capacitor/push-notifications')).PushNotifications });

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};
const write = (o) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {}
};

let waiting = null;
let listening = false;

// تجدد رمز FCM (إعادة تثبيت، مسح بيانات، استعادة جهاز، أو تدوير من Google): نُرسل الجديد للخادم فوراً
async function onRotate(token) {
  const s = read();
  if (!s.token || s.token === token) return;
  try {
    const r = await direct('app_register_push', { p_token: token, p_hide: !!s.hide });
    if (r.status === 'ok') write({ token, hide: !!s.hide, at: Date.now() });
  } catch {}
}

async function listen() {
  if (listening) return;
  listening = true;
  const { p } = await plugin();
  await p.addListener('registration', (t) => {
    if (waiting) waiting.resolve(t.value);
    else onRotate(t.value);
  });
  await p.addListener('registrationError', () => waiting?.reject(new Error('registration')));
}

async function getToken() {
  const { p } = await plugin();
  await listen();
  const got = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting = null;
      reject(new Error('timeout'));
    }, 15000);
    waiting = {
      resolve: (v) => {
        clearTimeout(timer);
        waiting = null;
        resolve(v);
      },
      reject: (e) => {
        clearTimeout(timer);
        waiting = null;
        reject(e);
      },
    };
  });
  await p.register();
  return got;
}

// سبب آخر فشل (للتشخيص: يظهر في رسالة التفعيل)
export let lastPushError = '';
// الخطوة الجارية الآن (للتشخيص عند التعليق)
export let pushStep = '';

// يسجّل الرمز على الخادم ويحفظ حالته محلياً. يرجع 'ok' | 'error'
async function sendToken(token, hide) {
  const r = await direct('app_register_push', { p_token: token, p_hide: !!hide });
  if (r.status !== 'ok') {
    lastPushError = 'server status=' + r.status;
    return 'error';
  }
  write({ token, hide: !!hide, at: Date.now() });
  return 'ok';
}

// قنوات أندرويد: المعرّفات يستعملها الخادم في channel_id. الإنشاء آمن إن كانت موجودة
const CHANNELS = [
  { id: 'marks', name: 'العلامات', description: 'إشعارات العلامات الجديدة', importance: 4 },
  { id: 'exam', name: 'الامتحانات', importance: 4 },
  { id: 'announcement', name: 'الإعلانات', importance: 3 },
  { id: 'update', name: 'التحديثات', importance: 2 },
  { id: 'general', name: 'عام', importance: 3 },
];

export async function ensureChannels() {
  if (!pushSupported() || Capacitor.getPlatform() !== 'android') return;
  const { p } = await plugin();
  for (const c of CHANNELS) {
    try {
      await p.createChannel({ ...c, visibility: 1, vibration: true });
    } catch {}
  }
}

// يطلب الإذن ويسجّل الرمز على الخادم. يرجع 'ok' | 'denied' | 'error'
export async function enablePush(hide) {
  let step = 'plugin';
  pushStep = step;
  lastPushError = '';
  try {
    const { p } = await plugin();
    step = 'permission';
    pushStep = step;
    let perm = await p.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') perm = await p.requestPermissions();
    if (perm.receive !== 'granted') {
      lastPushError = 'permission=' + perm.receive;
      return 'denied';
    }
    await ensureChannels();
    step = 'fcm-token';
    pushStep = step;
    const token = await getToken();
    step = 'server';
    pushStep = step;
    return await sendToken(token, hide);
  } catch (e) {
    lastPushError = `${step}: ${e?.message || e}`;
    console.warn('push', step, e?.message || e); // للتشخيص فقط: لا يظهر للمستخدم
    return 'error';
  }
}

// عند فتح التطبيق: نقارن الرمز الحالي بالمحفوظ، ويُعاد التسجيل إن تغيّر الرمز أو خيار الإخفاء أو مرّ أسبوع
export async function syncPush(hide) {
  try {
    const { p } = await plugin();
    const perm = await p.checkPermissions();
    if (perm.receive !== 'granted') return 'denied';
    const s = read();
    let token = null;
    try {
      token = await getToken(); // الرمز الحالي (محلي سريع، وقد يتجدد دون علمنا)
    } catch {}
    if (!token) return s.token && s.hide === !!hide && Date.now() - s.at < WEEK ? 'fresh' : await enablePush(hide);
    if (s.token === token && s.hide === !!hide && Date.now() - s.at < WEEK) return 'fresh';
    return await sendToken(token, hide);
  } catch {
    return 'error';
  }
}

export async function disablePush() {
  try {
    await direct('app_unregister_push');
  } catch {}
  write({});
  try {
    await (await plugin()).p.unregister();
  } catch {}
}

// onReceived: وصل إشعار والتطبيق مفتوح. onTap: ضغط المستخدم على إشعار
export async function watchPush({ onReceived, onTap }) {
  const { p } = await plugin();
  const a = await p.addListener('pushNotificationReceived', onReceived);
  const b = await p.addListener('pushNotificationActionPerformed', onTap);
  return () => {
    a.remove();
    b.remove();
  };
}
