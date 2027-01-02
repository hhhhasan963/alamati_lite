import LogoMark from './LogoMark.jsx';

// مؤشر الانتظار الموحّد: الشعار ونقاطه الأربع تقفز بالتتابع (CSS فقط).
// size = عرض الشعار بالبكسل.
export default function LogoLoader({ label, size = 100 }) {
  return (
    <div className="lloader" role="status" style={{ '--ls': size + 'px' }}>
      <LogoMark />
      {label && <p className="lcap">{label}...</p>}
    </div>
  );
}
