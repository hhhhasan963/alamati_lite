// نقطة على «علاماتي» حين تتغير العلامات ولم تُفتح الصفحة بعد
import { useEffect, useState } from 'react';

const KEY = 'alamati-lite.seen.v1';
export function useNewMark(student, viewing) {
  const [, setTick] = useState(0);
  const sig = student ? JSON.stringify((student.subjects || []).map((s) => [s.id, s.attempts?.map((a) => a.score ?? a.total)])) : '';
  const key = student ? `${KEY}:${student.id}:${student.department}` : '';
  const seen = key && localStorage.getItem(key);
  useEffect(() => {
    if (key && (viewing || seen === null)) {
      localStorage.setItem(key, sig);
      setTick((t) => t + 1);
    }
  }, [key, sig, viewing]);
  return !!seen && seen !== sig && !viewing;
}
