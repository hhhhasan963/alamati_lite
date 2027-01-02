import { useEffect, useState } from 'react';

// قائمة بطاقات المواد: تظهر البطاقات بالتتابع عند أول عرض فقط،
// ثم نوقف الحركة (settled) كي لا تُعاد عند كل رجوع إلى تبويب العلامات.
export default function CourseList({ children }) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 2000);
    return () => clearTimeout(t);
  }, []);
  return <div className={'courses' + (settled ? ' settled' : '')}>{children}</div>;
}
