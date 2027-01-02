import Icon from './Icon.jsx';
import { useState } from 'react';
import { isPass } from '../lib/grades.js';
import CountUp from './CountUp.jsx';

// index: ترتيب البطاقة داخل السنة، يحدد تأخير ظهورها بالتتابع
export default function CourseCard({ course, pass, index = 0 }) {
  const [open, setOpen] = useState(false);
  const ok = isPass(course, pass);
  const i = Math.min(index, 10);
  return (
    <button type="button" className={`course ${ok ? 't-vg' : 't-fail'}`} style={{ '--i': i }} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
      <span className="c-head">
        <span className="c-name">{course.name}</span>
        <b className="c-total"><CountUp value={course.total} final={course.total} ms={600} delay={i * 80 + 100} /></b>
        <span className={'chev' + (open ? ' open' : '')} aria-hidden="true"><Icon name="back" size={16} /></span>
      </span>
      <span className="c-more" aria-hidden={!open}>
        <span className="cm">
          <span className="c-line">
            <small>{course.label}</small>
          </span>
          {course.practical && (
            <span className="c-parts">
              <span>
                <small>النظري</small>
                <b>{course.theory ?? '—'}</b>
              </span>
              <span>
                <small>العملي</small>
                <b>{course.practical}</b>
              </span>
            </span>
          )}
          {course.prev.length > 0 && (
            <span className="c-prev">
              <small>العلامات السابقة</small>
              {course.prev.map((p) => (
                <span key={p.order} className="c-prow">
                  <span>{p.label}</span>
                  <b className={isPass(p, pass) ? 'ok' : 'bad'}>{p.total}</b>
                </span>
              ))}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
