// حفظ اختيارات الطالب على الجهاز (localStorage داخل التطبيق والمتصفح)
// ليفتح التطبيق مباشرة على صفحة العلامات في المرة القادمة.
import { FACULTIES } from '../data/faculties.js';

const KEY = 'alamati-lite.selection.v1';

export function saveSelection({ facultyId, department, studentId }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ facultyId, department, studentId }));
  } catch {}
}

export function clearSelection() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

// يرجع { faculty, department, studentId } أو null إذا لا يوجد محفوظ صالح
export function loadSelection() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { facultyId, department, studentId } = JSON.parse(raw);
    const faculty = FACULTIES.find((f) => f.id === facultyId);
    if (!faculty || !faculty.departments.includes(department) || !/^\d+$/.test(String(studentId))) {
      clearSelection(); // بيانات قديمة أو تالفة
      return null;
    }
    return { faculty, department, studentId: String(studentId) };
  } catch {
    return null;
  }
}
