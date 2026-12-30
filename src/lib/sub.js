// الاشتراك يقرره الخادم. هنا حالته للعرض، وقائمة طلاب الاشتراك المحفوظة محلياً (للتبديل)
import { useSyncExternalStore } from 'react';
import { getBinding, getSubscription } from './api.js';
import { pruneCache } from './cache.js';

const KEY = 'alamati-lite.sub.v1';
const EMPTY = { status: 'none', max: 1, expires: null, count: 0, list: [] };
const load = () => {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return EMPTY;
  }
};
let state = load();
const subs = new Set();
function set(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  subs.forEach((f) => f());
}
export const useSub = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
export const subState = () => state;
const same = (a, b) => String(a.id) === String(b.id) && a.departmentId === b.departmentId;
export const inList = (x) => state.status === 'active' && state.list.some((s) => same(s, x));
export const rememberStudent = (x) => set({ list: [...state.list.filter((s) => !same(s, x)), x] });

// عند الانتهاء أو الخروج من البريد: يبقى طالب الجهاز فقط
async function dropExtras() {
  const b = await getBinding();
  const keep = b ? { id: b.universityId, departmentId: b.departmentId } : null;
  set({ list: keep ? state.list.filter((s) => same(s, keep)) : [] });
  pruneCache(keep ? `${keep.departmentId}:${keep.id}` : null);
}

export async function refreshSub() {
  try {
    const r = await getSubscription();
    const count = Array.isArray(r.students) ? r.students.length : Number(r.students) || 0;
    set({ status: r.status, max: r.max_students || 1, expires: r.expires_at || null, count });
    if (r.status !== 'active' && state.list.length > 1) await dropExtras();
  } catch {} // دون اتصال: تبقى آخر حالة
}

export function clearSub() {
  set(EMPTY);
}
