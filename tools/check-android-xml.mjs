#!/usr/bin/env node
// يفحص ملفات XML في مشروع أندرويد قبل البناء. أهم قاعدة: التعليق <!-- ... --> لا يجوز أن يحوي «--» داخله
// ولا أن ينتهي بـ «-»، وإلا يفشل بناء أندرويد. ثم تطابق الوسوم المفتوحة والمغلقة.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'android';
const skip = new Set(['build', '.gradle', 'node_modules', '.idea']);
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (skip.has(n)) continue;
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p) : p.endsWith('.xml') && files.push(p);
  }
})(ROOT);

const errors = [];
const lineOf = (t, i) => t.slice(0, i).split('\n').length;
for (const f of files) {
  const t = readFileSync(f, 'utf8');
  const re = /<!--([\s\S]*?)-->/g;
  let m;
  while ((m = re.exec(t))) {
    if (m[1].includes('--')) errors.push(`${f}:${lineOf(t, m.index)} تعليق يحوي «--» (غير مسموح في XML)`);
    if (m[1].endsWith('-')) errors.push(`${f}:${lineOf(t, m.index)} تعليق ينتهي بـ «-»`);
  }
  const stripped = t.replace(/<!--[\s\S]*?-->/g, '');
  if (stripped.includes('<!--') || stripped.includes('-->')) errors.push(`${f}: تعليق غير مغلق`);
  // توازن الوسوم
  const stack = [];
  for (const tag of stripped.replace(/<\?[\s\S]*?\?>/g, '').matchAll(/<\/?([A-Za-z_][\w:.-]*)(?:\s[^<>]*?)?(\/?)>/g)) {
    const closing = tag[0].startsWith('</');
    if (tag[2] === '/') continue;
    if (!closing) stack.push(tag[1]);
    else if (stack.pop() !== tag[1]) {
      errors.push(`${f}: وسم الإغلاق </${tag[1]}> لا يطابق وسم الفتح`);
      break;
    }
  }
  if (stack.length && !errors.some((e) => e.startsWith(f))) errors.push(`${f}: وسم <${stack.pop()}> غير مغلق`);
}
if (errors.length) {
  console.error('✗ أخطاء XML في مشروع أندرويد:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${files.length} ملف XML سليم`);
