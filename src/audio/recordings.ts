/**
 * The player's own voice recordings, kept in this browser (IndexedDB) as data
 * URLs. "Save voice pack" + scripts/add_voices.mjs builds them into the game.
 */
import { create } from 'zustand';

export const useRecordings = create<{ clips: Record<string, string> }>()(() => ({ clips: {} }));

const open = () => new Promise<IDBDatabase>((ok, no) => {
  const req = indexedDB.open('kalesh-voices', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('clips');
  req.onsuccess = () => ok(req.result);
  req.onerror = () => no(req.error);
});
const store = async (mode: IDBTransactionMode) => (await open()).transaction('clips', mode).objectStore('clips');
const done = <T>(req: IDBRequest<T>) => new Promise<T>((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });

export async function loadRecordings() {
  if (typeof indexedDB === 'undefined') return;
  try {
    const s = await store('readonly');
    const [keys, values] = await Promise.all([done(s.getAllKeys()), done(s.getAll())]);
    useRecordings.setState({ clips: Object.fromEntries(keys.map((k, i) => [String(k), values[i] as string])) });
  } catch { /* private mode: the built-in voices still work */ }
}

export async function saveRecording(key: string, url: string | null) {
  const clips = { ...useRecordings.getState().clips };
  if (url) clips[key] = url;
  else delete clips[key];
  useRecordings.setState({ clips });
  try {
    const s = await store('readwrite');
    await done((url ? s.put(url, key) : s.delete(key)) as IDBRequest<unknown>);
  } catch { /* kept for this visit only */ }
}
