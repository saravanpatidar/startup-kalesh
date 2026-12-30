import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { world } from '../world';

/** Smooth follow camera. Drag to rotate, wheel or pinch to zoom. */
export function CameraRig({ overview, shake, closeup }: { overview: () => boolean; shake: () => number; closeup: () => boolean }) {
  const { camera, gl, size } = useThree();
  const target = useRef(new Vector3(0, 0, 0));
  const desired = useRef(new Vector3());

  useEffect(() => {
    const el = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const next = { x: e.clientX, y: e.clientY };
      pointers.set(e.pointerId, next);
      if (pointers.size === 1) {
        world.camera.yaw = Math.max(-1.1, Math.min(1.1, world.camera.yaw - (next.x - prev.x) * 0.006));
      } else {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) zoomBy(pinch / d);
        pinch = d;
      }
    };
    const up = (e: PointerEvent) => { pointers.delete(e.pointerId); pinch = 0; };
    const zoomBy = (f: number) => { world.camera.zoom = Math.max(0.65, Math.min(1.45, world.camera.zoom * f)); };
    const wheel = (e: WheelEvent) => zoomBy(e.deltaY > 0 ? 1.08 : 0.93);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [gl]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const portrait = Math.max(1, Math.min(1.5, (size.height / size.width) * 1.1));
    const menu = overview();
    const t = clock.elapsedTime;
    const yaw = menu ? Math.sin(t * 0.15) * 0.45 : world.camera.yaw;
    const dist = (menu ? 1.55 : world.camera.zoom * 1.08) * portrait;
    // stop at the office edges on wide screens; follow closely on narrow ones
    const limitX = size.width > size.height ? 5 : 9.5;
    const fx = menu ? 0 : Math.max(-limitX, Math.min(limitX, world.player.x * 0.9));
    const fz = menu ? -1 : Math.max(-3.5, Math.min(2.4, world.player.z * 0.65 - 0.8));
    if (closeup()) {
      // end of shift: swing round and look the character in the face
      world.player.heading = 0;
      const k = 1 - Math.exp(-dt * 3);
      target.current.lerp(desired.current.set(world.player.x, 1.3, world.player.z), k);
      camera.position.lerp(desired.current.set(world.player.x + Math.sin(t * 0.7) * 0.6, 2.6, world.player.z + 4.2 * portrait), k);
      camera.lookAt(target.current);
      return;
    }
    const k = 1 - Math.exp(-dt * 5);
    target.current.lerp(desired.current.set(fx, 0.5, fz), k);
    desired.current.set(
      target.current.x + Math.sin(yaw) * 8 * dist,
      10 * dist,
      target.current.z + Math.cos(yaw) * 8 * dist,
    );
    camera.position.lerp(desired.current, k);
    const s = shake();
    camera.lookAt(target.current.x + Math.sin(t * 47) * s, target.current.y + Math.cos(t * 53) * s, target.current.z);
  });
  return null;
}
