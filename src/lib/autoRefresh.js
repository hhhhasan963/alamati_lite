// جلب تلقائي بعد إشعارات العلامات. تصل الإشعارات تباعاً (ملف لكل مادة كل بضع ثوانٍ)، فنجمعها:
// مؤقت واحد معلّق كحد أقصى، وجلب واحد إضافي على الأكثر لما وصل أثناء جلب جارٍ.
// هكذا لا تتحول سلسلة إشعارات إلى سلسلة جلبات تُصعّد تهدئة الخادم.
export function createAutoRefresher({ isBusy, run, extraDelay = 5000 }) {
  let timer = 0;
  let again = false;
  const fire = () => {
    timer = 0;
    if (isBusy()) {
      again = true;
      return;
    }
    run();
  };
  return {
    // ms > 0: بعد تأخير (إن وُجد مؤقت معلّق فلا جديد). ms = 0: فوراً (الضغط على الإشعار) ويلغي المعلّق.
    schedule(ms) {
      if (isBusy()) {
        again = true;
        return;
      }
      if (timer) {
        if (ms > 0) return;
        clearTimeout(timer);
        timer = 0;
      }
      if (ms <= 0) fire();
      else timer = setTimeout(fire, ms);
    },
    // يُستدعى عند انتهاء أي جلب: ينفّذ الجلب الإضافي الواحد إن وصل إشعار أثناءه
    done() {
      if (again && !timer) {
        again = false;
        timer = setTimeout(fire, extraDelay);
      }
    },
    cancel() {
      clearTimeout(timer);
      timer = 0;
      again = false;
    },
  };
}
