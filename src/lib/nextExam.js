// الامتحان القادم للمواد المختارة (لشارة «برنامجي» وبطاقة الرئيسية)، وخيار إخفاء الشارة
import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchSchedule } from './examApi.js';
import { current, isPass, passMarkFor } from './grades.js';

export const scheduleKey = (s) => 'alamati-lite.schedule.v1:' + s.id + ':' + s.department;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
export const scheduleChanged = () => window.dispatchEvent(new Event('alamati:schedule'));

export function useNextExam(student) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!student) return undefined;
    const bump = () => setTick((t) => t + 1);
    window.addEventListener('alamati:schedule', bump);
    fetchSchedule().then((d) => {
      localStorage.setItem(scheduleKey(student), JSON.stringify(d));
      bump();
    }, () => {});
    const t = setInterval(bump, 60000);
    return () => {
      window.removeEventListener('alamati:schedule', bump);
      clearInterval(t);
    };
  }, [student?.id, student?.department]);
  const d = student && read(scheduleKey(student));
  if (!d || d.mode === 'classes') return null;
  const pass = passMarkFor(student.faculty);
  const passed = new Set(current(student).filter((c) => isPass(c, pass)).map((c) => c.name));
  const rows = (d.slots || [])
    .filter((s) => d.picked.includes(s.course_id))
    .map((s) => ({ name: d.courses.find((c) => c.id === s.course_id)?.name, at: new Date(`${s.date}T${s.time || '00:00'}`).getTime(), date: s.date }))
    .filter((r) => r.name && !passed.has(r.name) && r.at > Date.now())
    .sort((a, b) => a.at - b.at);
  if (!rows.length) return null;
  return { ...rows[0], days: Math.round((new Date(`${rows[0].date}T00:00`) - new Date().setHours(0, 0, 0, 0)) / 864e5) };
}

const HIDE = 'alamati-lite.hide-exam-badge.v1';
const subs = new Set();
export const setHideBadge = (on) => {
  localStorage.setItem(HIDE, on ? '1' : '');
  subs.forEach((f) => f());
};
export const useHideBadge = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => localStorage.getItem(HIDE) === '1');
