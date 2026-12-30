import { useGame } from '../src/store/gameStore';

export const g = () => useGame.getState();
export const patch = useGame.setState;

/** localStorage for tests that run in Node. */
export function fakeStorage() {
  const data = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) },
  });
  return data;
}
