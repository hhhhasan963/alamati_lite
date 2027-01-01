// الملف الوحيد المرتبط بخادم البرنامج. حسب رد مطوّر اللوحة
import { direct } from './rpc.js';

export const EXAMS_ENABLED = true;

// closed: أغلقتها اللوحة أو لا بيانات للقسم
export async function fetchSchedule() {
  const r = await direct('app_schedule');
  if (r.status === 'closed') return { closed: r.reason, mode: 'exam', courses: [], slots: [], picked: [] };
  if (r.status !== 'ok') throw new Error('schedule ' + r.status);
  return { mode: r.mode === 'classes' ? 'classes' : 'exam', courses: r.courses || [], slots: r.slots || [], picked: r.picked || [], remind: r.remind_time };
}
const ok = (r) => {
  if (r.status !== 'ok') throw new Error('schedule ' + r.status);
  return r;
};
// الاختيار وساعة التذكير لكل جهاز. الخادم يرسل التذكير وإشعار تغيير الموعد
export const savePicked = async (ids) => ok(await direct('app_schedule_pick', { p_ids: ids })).picked;
export const saveRemind = async (time) => ok(await direct('app_schedule_remind', { p_time: time })).remind_time; // null = إيقاف
