import { gradeOf } from '../lib/grades.js';
import Icon from './Icon.jsx';

export default function CourseCard({ course, pass }) {
  const g = gradeOf(course.total, pass);
  const fail = g.tone === 'fail';
  return (
    <article className={'course t-' + g.tone + (fail ? ' is-fail' : '')}>
      <div className="course-top">
        <div className="course-name">
          <h3>{fail && <Icon name="alert" size={16} stroke={2.4} />} {course.name}</h3>
          <span>{course.credits} ساعات</span>
        </div>
        <div className="course-mark">
          <b>{course.total}</b>
          <span className="badge">{g.label}</span>
        </div>
      </div>
      <div className="bar" role="progressbar" aria-valuenow={course.total} aria-valuemin="0" aria-valuemax="100">
        <i style={{ width: course.total + '%' }} />
      </div>
      <div className="course-parts">
        <span>أعمال الفصل <bdi>{course.coursework}/40</bdi></span>
        <span>الامتحان <bdi>{course.exam}/60</bdi></span>
      </div>
    </article>
  );
}
