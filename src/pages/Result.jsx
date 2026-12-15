import { useEffect, useMemo, useRef, useState } from 'react';
import Hero, { HeroChip } from '../components/Hero.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import CourseCard from '../components/CourseCard.jsx';
import ShareSheet from '../components/ShareSheet.jsx';
import PullIndicator from '../components/PullIndicator.jsx';
import Icon from '../components/Icon.jsx';
import { useNow } from '../hooks/useNow.js';
import { usePullToRefresh } from '../hooks/usePullToRefresh.js';
import { bestAttempts, fmt, gradeOf, passMarkFor, stats } from '../lib/grades.js';
import { ago, failedPhrase } from '../lib/time.js';

// بحث عربي متسامح: يتجاهل التشكيل واختلاف الألف والياء/الألف المقصورة والتاء المربوطة
const norm = (s) =>
  String(s).normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().trim();

const SORTS = [
  { value: 'default', label: 'الترتيب الأصلي' },
  { value: 'high', label: 'الأعلى علامة' },
  { value: 'low', label: 'الأدنى علامة' },
  { value: 'name', label: 'الاسم (أ-ي)' },
];

// صفحة عرض علامات الطالب: بطاقة الطالب + المعدل + الفصول + بحث/تصفية/ترتيب + مشاركة + تحديث
export default function Result({ student, fetchedAt, refreshing, online, active, onRefresh, onBack, onNewSearch, onToast }) {
  const [semRaw, setSem] = useState(student.semesters.length - 1); // أحدث فصل افتراضياً
  const sem = Math.min(semRaw, student.semesters.length - 1);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('default');
  const [q, setQ] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const now = useNow();
  const pull = usePullToRefresh(onRefresh, active && !refreshing);

  const pass = passMarkFor(student.faculty); // 50 للآداب و60 لغيرها
  const all = useMemo(() => bestAttempts(student.semesters), [student]);
  const total = useMemo(() => stats(all, pass), [all, pass]);
  const cur = student.semesters[sem] ?? { courses: [] };
  const curStats = useMemo(() => stats(cur.courses, pass), [cur, pass]);
  const g = gradeOf(total.avg, pass);

  const counts = useMemo(() => {
    const s = stats(cur.courses, pass);
    return { all: s.count, pass: s.passed, fail: s.failed };
  }, [cur, pass]);
  const tabs = useRef(null);
  useEffect(() => {
    const box = tabs.current;
    const on = box?.querySelector('.on');
    if (!active || !on) return;
    const a = on.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    box.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2);
  }, [sem, active]);

  const view = useMemo(() => {
    let list = cur.courses.slice();
    const nq = norm(q);
    if (nq) list = list.filter((c) => norm(c.name).includes(nq));
    if (filter === 'pass') list = list.filter((c) => c.score != null && c.score >= pass);
    if (filter === 'fail') list = list.filter((c) => c.score != null && c.score < pass);
    if (sort === 'high') list.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    else if (sort === 'low') list.sort((a, b) => (a.score ?? 101) - (b.score ?? 101));
    else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    return list;
  }, [cur, filter, sort, q, pass]);

  // أسهم لوحة المفاتيح بين تبويبات الفصول (السهم الأيمن = السابق في RTL)
  const onTabsKey = (e) => {
    const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (sem + d + student.semesters.length) % student.semesters.length;
    setSem(n);
    requestAnimationFrame(() => document.getElementById(`semtab-${n}`)?.focus());
  };

  const filtered = filter !== 'all' || q.trim() !== '';
  const reset = () => {
    setFilter('all');
    setQ('');
  };

  return (
    <main className="screen wide">
      <PullIndicator pull={pull} refreshing={refreshing} />
      <Hero
        title={student.name}
        bar={3}
        onBack={onBack}
        active={active}
        sig={[student.id, student.name, student.year, student.department].join('|')}
        actions={
          <>
            <HeroChip icon="refresh" label="تحديث" onClick={onRefresh} disabled={refreshing} spin={refreshing} />
            <HeroChip icon="share" label="مشاركة" onClick={() => setShareOpen(true)} />
          </>
        }
      >
        <span className="badge">{student.faculty}</span>
        <h1 data-bar="1">علاماتي</h1>
        <strong className="bname" data-bar="2">{student.name}</strong>
        <p>{student.year}</p>
        <span className="bsub" data-bar="3">{student.department} - <bdi dir="ltr">{student.id}</bdi></span>
      </Hero>

      <div className="result">
        <div className="result-side">
          <section className={'summary t-' + g.tone}>
            <div className="ring-wrap">
              <ScoreRing value={total.avg} tone={g.tone} />
              <div className="ring-num"><b>{total.avg == null ? '—' : fmt(total.avg)}</b><span>المعدل العام</span></div>
            </div>
            <ul className="kpis">
              <li><b>{g.label}</b><span>التقدير العام</span></li>
              <li><b>{total.count - total.passed}</b><span>مواد غير منجزة</span></li>
              <li className={total.failed ? 'bad' : ''}><b>{total.passed}/{total.count}</b><span>مواد ناجحة</span></li>
            </ul>
          </section>

          <p className={'updated' + (refreshing ? ' busy' : !online ? ' off' : '')} role="status">
            <i aria-hidden="true" />
            {refreshing ? 'جاري التحديث...' : !online ? `غير متصل · نسخة محفوظة (${ago(fetchedAt, now)})` : `آخر تحديث: ${ago(fetchedAt, now)}`}
          </p>
        </div>

        <div className="result-main">
          <div ref={tabs} className="tabs" role="tablist" aria-label="الفصول الدراسية" onKeyDown={onTabsKey}>
            {student.semesters.map((s, i) => {
              const m = s.name.match(/^(.*?)\s*(\d{4}-\d{4})$/);
              return (
                <button key={s.name} role="tab" id={`semtab-${i}`} aria-controls="sempanel" aria-selected={i === sem} tabIndex={i === sem ? 0 : -1} className={i === sem ? 'on' : ''} onClick={() => setSem(i)}>
                  <span>{m ? m[1] : s.name}</span>
                  {m && <small><bdi dir="ltr">{m[2]}</bdi></small>}
                </button>
              );
            })}
          </div>

          <div className="sem-head">
            <span>معدل الفصل</span>
            <b className={'t-' + gradeOf(curStats.avg, pass).tone}>{curStats.avg == null ? '—' : fmt(curStats.avg)}</b>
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
            <div className="courses" id="sempanel" role="tabpanel" aria-labelledby={`semtab-${sem}`}>{view.map((c) => <CourseCard key={c.id} course={c} pass={pass} />)}</div>
          ) : (
            <div className="empty-list">
              <p>لا توجد مواد مطابقة</p>
              {filtered && <button className="ghost" onClick={reset}>إعادة ضبط التصفية</button>}
            </div>
          )}

          <button className="ghost" onClick={onNewSearch}>بحث جديد</button>
        </div>
      </div>

      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} student={student} semIndex={sem} fetchedAt={fetchedAt} onToast={onToast} />
    </main>
  );
}
