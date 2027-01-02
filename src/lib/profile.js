// تعديلات الطالب على ملفه (الاسم والكنية والسنة)، محفوظة على الجهاز لكل طالب
import { useSyncExternalStore } from 'react';
import { loadSelection } from './storage.js';
import { yearName } from './api.js';

const KEY = 'alamati-lite.profile.v1';
let all = {};
try {
  all = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
} catch {}
const subs = new Set();
const keyFor = (id) => {
  const s = loadSelection();
  return `${s?.faculty.deptIds[s.department]}:${id}`;
};

export function useProfile(student) {
  const data = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => all);
  const key = keyFor(student?.id);
  const saved = data[key] || {};
  const words = (student?.name || '').trim().split(/\s+/);
  const n = ['عبد', 'أبو', 'ابو'].includes(words[0]) ? 2 : 1; // «عبد الله» اسم واحد
  const first = words.slice(0, n).join(' ');
  const last = words.slice(n).join(' ');
  const update = (patch) => {
    all = { ...all, [key]: { ...saved, ...patch } };
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {}
    subs.forEach((f) => f());
  };
  return { first: saved.first ?? first, last: saved.last ?? last, greetName: saved.first?.trim() || first, year: saved.year, phone: saved.phone, update };
}

// السنة الحالية من المواد، والخيارات منها حتى آخر سنة في الكلية
export function yearOptions(student, faculty = '') {
  const base = Math.max(1, ...(student?.subjects || []).map((s) => s.year || 0));
  const total = Math.max(base, /كهرب|مدني/.test(faculty) ? 5 : 4);
  return Array.from({ length: total - base + 1 }, (_, i) => base + i);
}

// الطالب كما يُعرض: بالسنة التي اختارها في ملفه
export function useShownStudent(student) {
  const { year } = useProfile(student);
  return yearOptions(student, student?.faculty).includes(year) ? { ...student, year: yearName(year) } : student;
}
