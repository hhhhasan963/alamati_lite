// آخر نتيجة لكل طالب (المفتاح: القسم:الرقم) لعرضها بدون إنترنت
import { loadSelection } from './storage.js';

const KEY = 'alamati-lite.cache.v5';
const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
};
const writeAll = (all) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
};
const keyFor = (studentId) => `${loadSelection()?.departmentId}:${studentId}`;

export function saveCache({ studentId, student, fetchedAt }) {
  writeAll({ ...readAll(), [keyFor(studentId)]: { student, fetchedAt } });
}

export function loadCache(studentId) {
  const c = readAll()[keyFor(studentId)];
  if (!c?.student || !Array.isArray(c.student.subjects) || !Number.isFinite(c.fetchedAt)) return null;
  return { student: c.student, fetchedAt: c.fetchedAt };
}

export function pruneCache(keep) {
  const all = readAll();
  writeAll(all[keep] ? { [keep]: all[keep] } : {});
}

export function clearCache() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
