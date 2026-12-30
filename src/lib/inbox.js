// حالة الصندوق المشتركة بين الجرس والبطاقة والصفحتين، مع نسخة محفوظة للعمل دون إنترنت
import { useSyncExternalStore } from 'react';
import * as api from './inboxApi.js';

const KEY = 'alamati-lite.inbox.v1';
const EMPTY = { owner: null, items: [], unread: 0, muted: [], failed: false };
let state = EMPTY;
const subs = new Set();

function set(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  subs.forEach((f) => f());
}

export const useInbox = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);

// owner يميّز الطالب: تغيّره يمسح صندوق الطالب السابق
export function startInbox(owner) {
  if (state.owner !== owner) {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    set(saved?.owner === owner ? saved : { ...EMPTY, owner });
  }
  return loadInbox();
}

export async function loadInbox() {
  const { owner } = state;
  if (!api.INBOX_ENABLED || !owner) return;
  try {
    const box = await api.fetchInbox();
    if (state.owner === owner) set({ ...box, failed: false });
  } catch {
    if (state.owner === owner) set({ failed: true });
  }
}

// تغيير فوري على الشاشة ثم حفظ، وإن فشل الحفظ يُعاد الجلب
const optimistic = (patch, save) => {
  set(patch);
  save().catch(loadInbox);
};

export function read(id) {
  const hit = state.items.filter((x) => !x.read && (id == null || x.id === id));
  optimistic(
    { items: state.items.map((x) => (id == null || x.id === id ? { ...x, read: true } : x)), unread: id == null ? 0 : Math.max(0, state.unread - hit.length) },
    () => api.markRead(id == null ? null : [id])
  );
}

export function remove(id) {
  const x = state.items.find((i) => i.id === id);
  optimistic({ items: state.items.filter((i) => i.id !== id), unread: Math.max(0, state.unread - (x && !x.read ? 1 : 0)) }, () => api.hideItem(id));
}

// النوع الواحد قد يقابل أكثر من kind في الخادم
export function setTypeMuted(kinds, off) {
  const rest = state.muted.filter((k) => !kinds.includes(k));
  set({ muted: off ? [...rest, ...kinds] : rest });
  Promise.all(kinds.map((k) => api.muteKind(k, off))).then(loadInbox, loadInbox);
}
