// الملف الوحيد المرتبط بخادم البرنامج. الأسماء والحقول مقترحة حتى يؤكدها مطوّر اللوحة
import { direct } from './rpc.js';

// اجعلها true بعد تجهيز دوال الخادم
export const EXAMS_ENABLED = false;

const ok = (r) => {
  if (r.status !== 'ok') throw new Error('schedule ' + r.status);
  return r;
};
// { mode: 'exam'|'classes', courses: [{id,name,year}], slots: [{course_id,date,day,time,room}], picked: [id] }
export async function fetchSchedule() {
  const r = ok(await direct('app_schedule'));
  return { mode: r.mode === 'classes' ? 'classes' : 'exam', courses: r.courses || [], slots: r.slots || [], picked: r.picked || [] };
}
// الخادم يرسل تذكير اليوم السابق وإشعار تغيير الموعد للمواد المختارة
export const savePicked = async (ids) => ok(await direct('app_schedule_pick', { p_ids: ids }));
