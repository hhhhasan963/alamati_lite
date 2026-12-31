// يبقي خانة الكتابة ظاهرة فوق لوحة المفاتيح وتحت الهيدر
const field = () => {
  const el = document.activeElement;
  return el?.matches?.('input:not([type=checkbox]):not([type=radio]), textarea, select') ? el : null;
};
let timer;
const lift = () => {
  clearTimeout(timer);
  // ننتظر ظهور لوحة المفاتيح وانكماش الهيدر
  timer = setTimeout(() => field()?.scrollIntoView({ block: 'center' }), 350);
};
document.addEventListener('focusin', lift);
window.visualViewport?.addEventListener('resize', lift);
