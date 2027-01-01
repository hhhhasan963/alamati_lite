// الاشتراك يقرره الخادم. هنا حالته للعرض، وقائمة طلاب الاشتراك المحفوظة محلياً (للتبديل)
import { useSyncExternalStore } from 'react';
import { getBinding, getSubscription, ownStudent } from './api.js';
import { cachedCount, pruneCache } from './cache.js';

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
export const isFull = (s) => s.status === 'active' && s.list.length >= s.max;
const same = (a, b) => String(a.id) === String(b.id) && a.departmentId === b.departmentId;
export const inList = (x) => state.status === 'active' && state.list.some((s) => same(s, x));
// يبقى على الجهاز طالبه فقط
export function purgeExtras() {
  const own = ownStudent();
  set(EMPTY);
  localStorage.removeItem('alamati-lite.friends.v1');
  if (own) pruneCache(`${own.departmentId}:${own.universityId}`);
  else if (cachedCount() > 1) pruneCache(null);
}

export async function refreshSub() {
  try {
    const r = await getSubscription();
    // الخادم يعيد الطلاب حتى لو انتهى الاشتراك: نعتمد على status
    if (r.status !== 'active' && (state.status === 'active' || cachedCount() > 1)) {
      await getBinding(); // متصلون الآن، فنأخذ طالب الجهاز الفعلي
      purgeExtras();
      set({ status: r.status });
      window.dispatchEvent(new Event('alamati:subended'));
      return;
    }
    const list = r.status === 'active' ? (r.students || []).map((s) => ({ id: String(s.university_id), departmentId: s.department_id, name: s.name })) : [];
    set({ status: r.status, max: r.max_students || 1, expires: r.expires_at || null, count: list.length, list });
    if (!ownStudent()) await getBinding();
  } catch {} // دون اتصال: تبقى آخر حالة
}
