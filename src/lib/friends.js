// أصدقاء الاشتراك: كل من في القائمة عدا صاحب الجهاز. عرض علاماتهم لا يغيّر طالب التطبيق
import { ownStudent } from './api.js';

export const FRIENDS_KEY = 'alamati-lite.friends.v1';
export const friendKey = (f) => `${f.departmentId}:${f.id}`;
export const friendsOf = (list) => {
  const own = ownStudent();
  return list.filter((s) => !own || String(s.id) !== own.universityId || s.departmentId !== own.departmentId);
};
export const friendCache = () => {
  try {
    return JSON.parse(localStorage.getItem(FRIENDS_KEY) || '{}');
  } catch {
    return {};
  }
};
export const saveFriend = (f, student) => localStorage.setItem(FRIENDS_KEY, JSON.stringify({ ...friendCache(), [friendKey(f)]: student }));
