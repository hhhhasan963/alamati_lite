import { rpc } from './rpc.js';

export { OfflineError } from './rpc.js';

const SESSIONS = { 1: 'الفصل الأول', 2: 'الفصل الثاني', 3: 'الدورة التكميلية' };
const YEARS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];

export function toStudent(row, { id, faculty, department }) {
  const groups = new Map();
  let maxYear = 0;
  for (const m of row.marks) {
    const key = `${m.academic_year}-${m.semester}`;
    if (!groups.has(key)) {
      const label = SESSIONS[m.semester] ?? `الدورة ${m.semester}`;
      groups.set(key, { key, name: `${label} ${m.academic_year}`, courses: [] });
    }
    maxYear = Math.max(maxYear, m.study_year || 0);
    groups.get(key).courses.push({
      id: m.subject_id,
      name: m.subject,
      year: m.study_year,
      theory: m.theory || null,
      practical: m.practical || null,
      total: m.total || m.status || (m.total_num ?? '—').toString(),
      score: m.total_num == null ? null : Number(m.total_num),
      status: m.status || null,
    });
  }
  return {
    id,
    name: row.name,
    faculty,
    department,
    year: maxYear ? `السنة ${YEARS[maxYear - 1] ?? maxYear}` : '',
    semesters: [...groups.values()],
  };
}

export async function fetchStudent(id, facultyName, department, departmentId) {
  const row = await rpc('get_student_marks', { p_department_id: departmentId, p_university_id: Number(id) });
  return row ? toStudent(row, { id, faculty: facultyName, department }) : null;
}
