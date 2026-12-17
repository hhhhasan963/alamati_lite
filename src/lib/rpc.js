import { SUPABASE_URL, SUPABASE_KEY, TEST_KEY } from '../data/config.js';
import { loadDeviceCode } from './deviceLock.js';

let device = null;
export const getDevice = () => (device ??= loadDeviceCode().then((d) => d.code));

export class OfflineError extends Error {
  constructor() {
    super('offline');
    this.name = 'OfflineError';
  }
}

export async function rpc(name, params = {}, { withDevice = false, withKey = true } = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new OfflineError();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...(withKey ? { p_key: TEST_KEY } : {}), ...(withDevice ? { p_device: await getDevice() } : {}), ...params }),
      signal: abort.signal,
    });
    if (!res.ok) throw new Error('server ' + res.status);
    return await res.json();
  } catch (e) {
    if (e instanceof TypeError || e.name === 'AbortError') throw new OfflineError();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
