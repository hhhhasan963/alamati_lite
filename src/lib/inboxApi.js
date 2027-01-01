// الملف الوحيد المرتبط بخادم صندوق الإشعارات (الأسماء حسب رد مطوّر الخادم)
import { direct } from './rpc.js';

export const INBOX_ENABLED = true;

const ok = (r) => {
  if (r.status !== 'ok') throw new Error('inbox ' + r.status);
  return r;
};

// الخادم يعيد kind فقط حالياً. إن أضاف type لاحقاً استُعمل مباشرة
const KIND_TYPE = { mark: 'marks', changed: 'marks', announce: 'announcement', urgent: 'announcement' };
const item = (x) => ({ id: x.id, type: x.type || KIND_TYPE[x.kind] || 'general', title: x.title || '', body: x.body || '', url: x.url || null, page: x.page || null, at: x.ts * 1000, read: !!x.read });

export async function fetchInbox() {
  const r = ok(await direct('app_inbox', { p_limit: 50 }));
  return { items: (r.items || []).map(item), unread: r.unread || 0, muted: r.muted || [], muteKinds: r.mute_kinds || ['mark', 'changed', 'announce'] };
}
export const markRead = async (ids) => ok(await direct('app_inbox_read', { p_ids: ids })); // null = الكل
export const hideItem = async (id) => ok(await direct('app_inbox_hide', { p_id: id }));
export const muteKind = async (kind, muted) => ok(await direct('app_inbox_mute', { p_kind: kind, p_muted: muted }));
