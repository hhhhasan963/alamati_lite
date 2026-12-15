// رسم صورة النتيجة على Canvas (للمشاركة كصورة أو PDF). دائماً بألوان فاتحة ليسهل طباعتها.
import { fmt, gradeOf, passMarkFor, stats } from './grades.js';
import { IS_DEMO } from '../data/students.js';
import { APP_VERSION } from '../version.js';
import logoUrl from '../assets/logo.png';

const W = 1080;
const M = 40;
const FONT = 'Cairo, "Segoe UI", Tahoma, sans-serif';
const C = {
  bg: '#F4F9FF', card: '#FFFFFF', line: '#DBE9F8', ink: '#17407F', muted: '#6B7A90', failTint: '#FFF6F6',
  tone: { ex: ['#0E9F6E', '#DCF5EA'], vg: ['#0AA0E0', '#DFF2FC'], gd: ['#3B6FD4', '#E3EBFA'], ok: ['#D9890B', '#FDF0D8'], fail: ['#DC3C3C', '#FDE3E3'] },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) return ctx.roundRect(x, y, w, h, r);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// نص مع اختصار بنقاط إذا زاد عن العرض. align: right | left | center
function text(ctx, str, x, y, { size = 28, weight = 600, color = C.ink, align = 'right', maxW } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.direction = 'rtl';
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  let s = String(str);
  if (maxW && ctx.measureText(s).width > maxW) {
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    s += '…';
  }
  ctx.fillText(s, x, y);
}

const loadImage = (src) =>
  new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

const ROW_H = 118, ROW_GAP = 14, HEAD_H = 210, SUM_H = 190, TITLE_H = 76, FOOT_H = 96;

// يرجع Canvas جاهزاً. semesters: الفصول المراد رسمها (مصفوفة من student.semesters)
export async function renderResultCanvas({ student, semesters, fetchedAt }) {
  try {
    await document.fonts.load(`700 40px Cairo`);
    await document.fonts.load(`500 28px Cairo`);
  } catch {}
  const logo = await loadImage(logoUrl).catch(() => null);

  const pass = passMarkFor(student.faculty);
  const all = student.semesters.flatMap((s) => s.courses);
  const total = stats(all, pass);
  const g = gradeOf(total.avg, pass);

  let H = M + HEAD_H + 20 + SUM_H + 10;
  for (const s of semesters) H += TITLE_H + s.courses.length * (ROW_H + ROW_GAP);
  H += FOOT_H;

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // ---- بطاقة الطالب
  let y = M;
  const grad = ctx.createLinearGradient(W - M, y, M, y + HEAD_H);
  grad.addColorStop(0, '#17407F');
  grad.addColorStop(1, '#1F5AA8');
  ctx.fillStyle = grad;
  rr(ctx, M, y, W - 2 * M, HEAD_H, 36);
  ctx.fill();
  const xr = W - M - 34;
  text(ctx, student.name, xr, y + 82, { size: 48, weight: 800, color: '#fff', maxW: 640 });
  text(ctx, `${student.faculty} · ${student.department}`, xr, y + 132, { size: 30, weight: 500, color: '#ffffffe6', maxW: 640 });
  text(ctx, `${student.year} · الرقم الجامعي ${student.id}`, xr, y + 176, { size: 28, weight: 500, color: '#ffffffcc', maxW: 640 });
  if (logo) {
    const lh = 150, lw = (logo.width / logo.height) * lh;
    ctx.drawImage(logo, M + 34, y + (HEAD_H - lh) / 2, lw, lh);
  }

  // ---- ملخص المعدل
  y += HEAD_H + 20;
  ctx.fillStyle = C.card;
  rr(ctx, M, y, W - 2 * M, SUM_H, 32);
  ctx.fill();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 3;
  ctx.stroke();
  const [tc, tbg] = C.tone[g.tone];
  const cx = W - M - 24 - 92, cy = y + SUM_H / 2, R = 74;
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.strokeStyle = tbg;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = tc;
  ctx.beginPath();
  // يبدأ من الأعلى مع عقارب الساعة (مثل الحلقة على الشاشة)
  ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0, Math.min(100, total.avg))) / 100, false);
  ctx.stroke();
  text(ctx, fmt(total.avg), cx, cy + 6, { size: 46, weight: 800, color: tc, align: 'center' });
  text(ctx, 'المعدل العام', cx, cy + 36, { size: 18, weight: 500, color: C.muted, align: 'center' });
  const kx = cx - R - 40;
  const rows = [['التقدير العام', g.label], ['ساعات منجزة', `${total.passedCredits}/${total.credits}`], ['مواد ناجحة', `${total.passed}/${all.length}`]];
  rows.forEach(([k, v], i) => {
    const ry = y + 62 + i * 52;
    text(ctx, k, kx, ry, { size: 26, weight: 500, color: C.muted });
    text(ctx, v, M + 44, ry, { size: 30, weight: 800, color: i === 2 && total.failed ? C.tone.fail[0] : C.ink, align: 'left' });
  });
  y += SUM_H + 10;

  // ---- الفصول
  for (const sem of semesters) {
    const ss = stats(sem.courses, pass);
    const sg = gradeOf(ss.avg, pass);
    y += 14;
    text(ctx, sem.name.replace(/(\d{4}-\d{4})/, '\u2066$1\u2069'), W - M - 6, y + 40, { size: 34, weight: 800, color: C.ink });
    const pill = `معدل الفصل ${fmt(ss.avg)}`;
    ctx.font = `800 26px ${FONT}`;
    const pw = ctx.measureText(pill).width + 40;
    ctx.fillStyle = C.tone[sg.tone][1];
    rr(ctx, M + 6, y + 8, pw, 48, 24);
    ctx.fill();
    text(ctx, pill, M + 6 + pw / 2, y + 41, { size: 26, weight: 800, color: C.tone[sg.tone][0], align: 'center' });
    y += TITLE_H - 14;

    for (const c of sem.courses) {
      const cg = gradeOf(c.total, pass);
      const [col, bg] = C.tone[cg.tone];
      const failed = cg.tone === 'fail';
      ctx.fillStyle = failed ? C.failTint : C.card;
      rr(ctx, M, y, W - 2 * M, ROW_H, 26);
      ctx.fill();
      ctx.strokeStyle = failed ? '#F6CACA' : C.line;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = col;
      rr(ctx, W - M - 10, y + 16, 10, ROW_H - 32, 5);
      ctx.fill();
      text(ctx, c.name, W - M - 34, y + 46, { size: 32, weight: 800, color: C.ink, maxW: 600 });
      text(ctx, `${c.credits} ساعات · أعمال الفصل ${c.coursework}/40 · الامتحان ${c.exam}/60`, W - M - 34, y + 84, { size: 24, weight: 500, color: C.muted, maxW: 640 });
      text(ctx, String(c.total), M + 34, y + 70, { size: 56, weight: 800, color: col, align: 'left' });
      ctx.font = `700 24px ${FONT}`;
      const bw = ctx.measureText(cg.label).width + 34;
      ctx.fillStyle = bg;
      rr(ctx, M + 150, y + 36, bw, 40, 20);
      ctx.fill();
      text(ctx, cg.label, M + 150 + bw / 2, y + 65, { size: 24, weight: 700, color: col, align: 'center' });
      // شريط التقدم (يمتلئ من اليمين)
      const bx = M + 34, bwid = W - 2 * M - 68 - 20;
      ctx.fillStyle = bg;
      rr(ctx, bx, y + ROW_H - 22, bwid, 8, 4);
      ctx.fill();
      ctx.fillStyle = col;
      const fw = (bwid * Math.max(0, Math.min(100, c.total))) / 100;
      rr(ctx, bx + bwid - fw, y + ROW_H - 22, fw, 8, 4);
      ctx.fill();
      y += ROW_H + ROW_GAP;
    }
  }

  // ---- التذييل
  const when = new Date(fetchedAt || Date.now());
  const d = `${when.getFullYear()}/${String(when.getMonth() + 1).padStart(2, '0')}/${String(when.getDate()).padStart(2, '0')}`;
  text(ctx, `علاماتي لايت ${APP_VERSION} · آخر تحديث ${d}`, W / 2, H - 52, { size: 24, weight: 500, color: C.muted, align: 'center' });
  if (IS_DEMO) text(ctx, 'بيانات تجريبية للعرض فقط', W / 2, H - 20, { size: 22, weight: 500, color: '#9AA8BD', align: 'center' });
  return cv;
}

export const canvasToBlob = (cv, type = 'image/png', q = 0.92) =>
  new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), type, q));
