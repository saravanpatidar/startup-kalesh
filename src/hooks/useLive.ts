import { useEffect, useRef } from 'react';

/** Per-frame callback that only runs while `live` (i.e. not paused or covered). */
export function useLive(live: boolean, cb: (dt: number) => void) {
  const fn = useRef(cb);
  fn.current = cb;
  useEffect(() => {
    if (!live) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      fn.current(Math.min(0.1, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [live]);
}
