// بيانات الإشعار القادمة من اللوحة (data)
const MESSAGE_TYPES = ['exam', 'announcement', 'update', 'general', 'announce', 'urgent'];

export const isMessage = (data) => MESSAGE_TYPES.includes(data?.type);

// روابط https فقط، وتُفتح خارج الـ WebView الرئيسي (Capacitor يحوّلها للمتصفح)
export function openPushUrl(url) {
  if (typeof url === 'string' && url.startsWith('https://')) window.open(url, '_blank', 'noopener');
}

// إشعار يخص الاشتراك: من page إن أرسلها الخادم، وإلا من العنوان
export const isSubscriptionNotice = (data, title) => data?.page === 'subscription' || /اشتراك/.test(title || data?.title || '');
