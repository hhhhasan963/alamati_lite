import { rpc } from './rpc.js';

export { OfflineError } from './rpc.js';

const SESSIONS = { 1: 'الفصل الأول', 2: 'الفصل الثاني', 3: 'الدورة التكميلية' };
const YEARS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];
export const yearName = (y) => `السنة ${YEARS[y - 1] ?? y}`;

// كل مادة: محاولاتها مرتبة من الأقدم إلى الأحدث (آخرها هي المعروضة)
export function toStudent(row, { id, faculty, department }) {
  const subjects = new Map();
  let maxYear = 0;
  for (const m of row.marks) {
    maxYear = Math.max(maxYear, m.study_year || 0);
    if (!subjects.has(m.subject_id)) subjects.set(m.subject_id, { id: m.subject_id, name: m.subject, year: m.study_year, attempts: [] });
    subjects.get(m.subject_id).attempts.push({
      order: `${m.academic_year}-${m.semester}`,
      label: `${SESSIONS[m.semester] ?? `الدورة ${m.semester}`} ${m.academic_year}`,
      theory: m.theory || null,
      practical: m.practical || null,
      total: m.total || m.status || (m.total_num ?? '—').toString(),
      score: m.total_num == null ? null : Number(m.total_num),
      status: m.status || null,
    });
  }
  const list = [...subjects.values()];
  for (const s of list) s.attempts.sort((x, y) => (x.order < y.order ? -1 : x.order > y.order ? 1 : 0));
  list.sort((x, y) => x.year - y.year || x.name.localeCompare(y.name, 'ar'));
  return { id, name: row.name, faculty, department, year: maxYear ? yearName(maxYear) : '', subjects: list };
}

export async function fetchStudent(id, facultyName, department, departmentId) {
  const row = await rpc('get_student_marks', { p_department_id: departmentId, p_university_id: Number(id) });
  return row ? toStudent(row, { id, faculty: facultyName, department }) : null;
}
