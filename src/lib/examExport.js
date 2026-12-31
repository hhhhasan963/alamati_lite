// مشاركة البرنامج صورةً، أو ملف تقويم .ics
import { shareBlob } from './share.js';

export async function shareImage(title, rows) {
  await document.fonts?.ready;
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 220 + rows.length * 150;
  const g = c.getContext('2d');
  g.direction = 'rtl';
  g.textAlign = 'right';
  g.fillStyle = '#F4F9FF';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#17407F';
  g.font = 'bold 56px Cairo, sans-serif';
  g.fillText(title, 1020, 120);
  rows.forEach((r, i) => {
    g.font = 'bold 40px Cairo, sans-serif';
    g.fillText(r.name, 1020, 230 + i * 150, 960);
    g.font = '32px Cairo, sans-serif';
    g.fillText(r.info, 1020, 290 + i * 150, 960);
  });
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  return shareBlob(blob, 'schedule.png', title);
}

const esc = (s) => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
const stamp = (d) => d.replace(/[-:]/g, '');

// مواعيد الامتحان فقط، بتوقيت الجوال، ومع تذكير قبل يوم
export function shareCalendar(title, rows) {
  const events = rows
    .filter((r) => r.date && r.time)
    .flatMap((r) => [
      'BEGIN:VEVENT', `UID:${r.id}-${r.date}@alamati-lite`, `DTSTAMP:${stamp(new Date().toISOString().slice(0, 19))}Z`,
      `DTSTART:${stamp(r.date)}T${stamp(r.time.slice(0, 5))}00`, 'DURATION:PT2H', `SUMMARY:${esc(r.name)}`,
      ...(r.room ? [`LOCATION:${esc(r.room)}`] : []),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.name)}`, 'END:VALARM', 'END:VEVENT',
    ]);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//alamati-lite//AR', ...events, 'END:VCALENDAR'].join('\r\n');
  return shareBlob(new Blob([ics], { type: 'text/calendar' }), 'schedule.ics', title);
}
