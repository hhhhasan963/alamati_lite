// جسر الجهاز: معرّف الجهاز (إضافة Android محلية DeviceLock). على الويب بديل للتجربة.
import { registerPlugin } from '@capacitor/core';
import { isNative } from './native.js';

const Native = registerPlugin('DeviceLock');
const LS_WEBDEV = 'alamati-lite.webdevice.v1';

// ----- رمز الجهاز: لا تغيّر الخوارزمية ولا الـ salt، فعليهما يعتمد ربط كل الأجهزة -----
const enc = new TextEncoder();
const subtle = () => globalThis.crypto.subtle;
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function base32(bytes) {
  let bits = 0;
  let val = 0;
  let out = '';
  for (const b of bytes) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export async function makeDeviceCode(rawId, salt = 'alamati-lite') {
  const h = new Uint8Array(await subtle().digest('SHA-256', enc.encode(`${salt}:${rawId}`)));
  return base32(h.slice(0, 10)); // 80 بت = 16 حرفاً
}

// ----- معرّف الجهاز الخام → رمز الجهاز (16 حرفاً) -----
export async function loadDeviceCode() {
  let raw = null;
  let source = 'web';
  if (isNative) {
    try {
      const r = await Native.getDeviceId();
      if (r?.id) {
        raw = r.id;
        source = 'android';
      }
    } catch {}
  }
  if (!raw) {
    try {
      raw = localStorage.getItem(LS_WEBDEV);
      if (!raw) {
        raw = (crypto.randomUUID?.() ?? String(Math.random()).slice(2) + Date.now());
        localStorage.setItem(LS_WEBDEV, raw);
      }
    } catch {
      raw = 'fallback-' + Date.now();
    }
  }
  return { code: await makeDeviceCode(raw), source };
}
