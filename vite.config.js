import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// الإشعارات تُفعَّل تلقائياً إن وُجد android/app/google-services.json (فلا حاجة لضبط VITE_PUSH يدوياً ولا لتعديل الـworkflow).
// ولا يُستبدل ما ضُبط صراحةً (مثلاً VITE_PUSH=0 لإيقافها).
if (process.env.VITE_PUSH === undefined && existsSync(new URL('./android/app/google-services.json', import.meta.url))) {
  process.env.VITE_PUSH = '1';
}

// base: './' مهم: داخل التطبيق تُحمَّل الملفات من نظام الجوال لا من جذر موقع.
export default defineConfig({
  base: './',
  plugins: [react()],
});
