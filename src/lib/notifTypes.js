export const TYPES = [
  { id: 'marks', kinds: ['mark', 'changed'], name: 'العلامات', desc: 'علامة جديدة أو تعديل' },
  { id: 'exam', kinds: ['exam'], name: 'الامتحانات', desc: 'مواعيد وتعليمات' },
  { id: 'announcement', kinds: ['announce'], name: 'الإعلانات', desc: 'أخبار الجامعة والكلية' },
  { id: 'update', kinds: ['update'], name: 'التحديثات', desc: 'جديد التطبيق' },
  { id: 'general', kinds: ['general'], name: 'عام', desc: 'رسائل أخرى' },
];
export const typeName = (id) => TYPES.find((t) => t.id === id)?.name || 'عام';
