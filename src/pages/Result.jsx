import { useMemo, useState } from 'react';
import TopBar, { IconButton } from '../components/TopBar.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import CourseCard from '../components/CourseCard.jsx';
import ShareSheet from '../components/ShareSheet.jsx';
import PullIndicator from '../components/PullIndicator.jsx';
import Icon from '../components/Icon.jsx';
import { useNow } from '../hooks/useNow.js';
import { usePullToRefresh } from '../hooks/usePullToRefresh.js';
import { PASS_MARK, fmt, gradeOf, stats } from '../lib/grades.js';
import { IS_DEMO } from '../data/students.js';
import { ago, failedPhrase } from '../lib/time.js';

// بحث عربي متسامح: يتجاهل التشكيل واختلاف الألف والياء/الألف المقصورة والتاء المربوطة
const norm = (s) =>
  String(s).normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().trim();

const SORTS = [
  { value: 'default', label: 'الترتيب الأصلي' },
  { value: 'high', label: 'الأعلى علامة' },
  { value: 'low', label: 'الأدنى علامة' },
  { value: 'name', label: 'الاسم (أ-ي)' },
  { value: 'credits', label: 'الأكثر ساعات' },
];

// صفحة عرض علامات الطالب: بطاقة الطالب + المعدل + الفصول + بحث/تصفية/ترتيب + مشاركة + تحديث
export default function Result({ student, fetchedAt, refreshing, online, active, onRefresh, onNewSearch, onToast }) {
  const [semRaw, setSem] = useState(student.semesters.length - 1); // أحدث فصل افتراضياً
  const sem = Math.min(semRaw, student.semesters.length - 1);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('default');
  const [q, setQ] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const now = useNow();
  const pull = usePullToRefresh(onRefresh, active && !refreshing);

  const all = useMemo(() => student.semesters.flatMap((s) => s.courses), [student]);
  const total = useMemo(() => stats(all), [all]);
  const cur = student.semesters[sem];
  const curStats = useMemo(() => stats(cur.courses), [cur]);
  const g = gradeOf(total.avg);

  const counts = useMemo(() => {
    const pass = cur.courses.filter((c) => c.total >= PASS_MARK).length;
    return { all: cur.courses.length, pass, fail: cur.courses.length - pass };
  }, [cur]);

  const view = useMemo(() => {
    let list = cur.courses.slice();
    const nq = norm(q);
    if (nq) list = list.filter((c) => norm(c.name).includes(nq));
    if (filter === 'pass') list = list.filter((c) => c.total >= PASS_MARK);
    if (filter === 'fail') list = list.filter((c) => c.total < PASS_MARK);
    if (sort === 'high') list.sort((a, b) => b.total - a.total);
    else if (sort === 'low') list.sort((a, b) => a.total - b.total);
    else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    else if (sort === 'credits') list.sort((a, b) => b.credits - a.credits || a.name.localeCompare(b.name, 'ar'));
    return list;
  }, [cur, filter, sort, q]);

  const filtered = filter !== 'all' || q.trim() !== '';
  const reset = () => {
    setFilter('all');
    setQ('');
  };

  return (
    <main className="screen wide">
      <PullIndicator pull={pull} refreshing={refreshing} />
      <TopBar title="علاماتي" onBack={onNewSearch}>
        <IconButton icon="refresh" label="تحديث" onClick={onRefresh} disabled={refreshing} spin={refreshing} />
        <IconButton icon="share" label="مشاركة" onClick={() => setShareOpen(true)} />
      </TopBar>

      <div className="result">
        <div className="result-side">
          <section className="student">
            <div className="avatar" aria-hidden="true">{student.name.trim()[0]}</div>
            <div>
              <h2>{student.name}</h2>
              <p>{student.faculty} · {student.department}</p>
              <p>{student.year} · الرقم الجامعي <bdi dir="ltr">{student.id}</bdi></p>
            </div>
          </section>

          <section className={'summary t-' + g.tone}>
            <div className="ring-wrap">
              <ScoreRing value={total.avg} tone={g.tone} />
              <div className="ring-num"><b>{fmt(total.avg)}</b><span>المعدل العام</span></div>
            </div>
            <ul className="kpis">
              <li><b>{g.label}</b><span>التقدير العام</span></li>
              <li><b>{total.passedCredits}/{total.credits}</b><span>ساعات منجزة</span></li>
              <li className={total.failed ? 'bad' : ''}><b>{total.passed}/{all.length}</b><span>مواد ناجحة</span></li>
            </ul>
          </section>

          <p className={'updated' + (refreshing ? ' busy' : !online ? ' off' : '')} role="status">
            <i aria-hidden="true" />
            {refreshing ? 'جاري التحديث...' : !online ? `غير متصل · نسخة محفوظة (${ago(fetchedAt, now)})` : `آخر تحديث: ${ago(fetchedAt, now)}`}
          </p>
        </div>

        <div className="result-main">
          <div className="tabs" role="tablist">
            {student.semesters.map((s, i) => {
              const m = s.name.match(/^(.*?)\s*(\d{4}-\d{4})$/);
              return (
                <button key={s.name} role="tab" aria-selected={i === sem} className={i === sem ? 'on' : ''} onClick={() => setSem(i)}>
                  <span>{m ? m[1] : s.name}</span>
                  {m && <small><bdi dir="ltr">{m[2]}</bdi></small>}
                </button>
              );
            })}
          </div>

          <div className="sem-head">
            <span>معدل الفصل</span>
            <b className={'t-' + gradeOf(curStats.avg).tone}>{fmt(curStats.avg)}</b>
          </div>

          {counts.fail > 0 && filter !== 'fail' && (
            <div className="alert t-fail" role="alert">
              <Icon name="alert" size={20} />
              <span>لديك {failedPhrase(counts.fail)} في هذا الفصل</span>
              <button onClick={() => { setQ(''); setFilter('fail'); }}>عرض</button>
            </div>
          )}

          <div className="tools">
            <label className="searchbox">
              <Icon name="search" size={18} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن مادة" aria-label="ابحث عن مادة" enterKeyHint="search" />
            </label>
            <div className="filterrow">
              <div className="chips" role="group" aria-label="تصفية المواد">
                {[['all', 'الكل'], ['pass', 'ناجح'], ['fail', 'راسب']].map(([k, label]) => (
                  <button key={k} className={'chip' + (k === 'fail' ? ' f' : '') + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                    {label} <bdi>{counts[k]}</bdi>
                  </button>
                ))}
              </div>
              <label className="sortsel">
                <span className="sr">ترتيب المواد</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="ترتيب المواد">
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
            </div>
          </div>

          {view.length ? (
            <div className="courses">{view.map((c) => <CourseCard key={c.id} course={c} />)}</div>
          ) : (
            <div className="empty-list">
              <p>لا توجد مواد مطابقة</p>
              {filtered && <button className="ghost" onClick={reset}>إعادة ضبط التصفية</button>}
            </div>
          )}

          {IS_DEMO && <p className="demo-note">بيانات تجريبية للعرض فقط</p>}
          <button className="ghost" onClick={onNewSearch}>بحث جديد</button>
        </div>
      </div>

      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} student={student} semIndex={sem} fetchedAt={fetchedAt} onToast={onToast} />
    </main>
  );
}
