import { useState } from 'react';
import { gradeOf } from '../lib/grades.js';

export default function CourseCard({ course, pass }) {
  const [open, setOpen] = useState(false);
  const g = gradeOf(course.score, pass);
  const rows = [
    ['النظري', course.theory],
    ['العملي', course.practical],
    ['الحالة', course.status],
    ['سنة المادة', course.year],
  ].filter(([, v]) => v != null && v !== '');
  return (
    <button type="button" className={`course t-${g.tone}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
      <span className="c-head">
        <span className="c-name">{course.name}</span>
        <span className="c-side">
          <b className="c-total">{course.total}</b>
          {course.score != null && <em className="c-grade">{g.label}</em>}
        </span>
      </span>
      {open && (
        <span className="c-more">
          {rows.map(([k, v]) => (
            <span key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
