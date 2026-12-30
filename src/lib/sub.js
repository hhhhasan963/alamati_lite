// الاشتراك يقرره الخادم. هنا حالته للعرض، وقائمة طلاب الاشتراك المحفوظة محلياً (للتبديل)
import { useSyncExternalStore } from 'react';
import { getSubscription } from './api.js';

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
export async function refreshSub() {
  try {
    const r = await getSubscription();
    // القائمة من الخادم هي المصدر، وتُحفظ للعمل دون اتصال
    const list = (r.students || []).map((s) => ({ id: String(s.university_id), departmentId: s.department_id, name: s.name }));
    set({ status: r.status, max: r.max_students || 1, expires: r.expires_at || null, count: list.length, list });
  } catch {} // دون اتصال: تبقى آخر حالة
}

export function clearSub() {
  set(EMPTY);
}
