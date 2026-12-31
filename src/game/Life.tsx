/** Office life: colleagues on chai runs, a patrolling boss, a dog and the delivery guy. Decoration only. */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import type { Group, MeshBasicMaterial } from 'three';
import { Humanoid } from './player/Humanoid';
import { turn } from './player/Player';
import { DESKS, OBSTACLES } from './environment/layout';
import { findPath, type Vec2 } from './physics/collision';
import { useGame } from '../store/gameStore';
import { textTexture } from '../utils/textures';
import { EVENTS } from './events/eventDefs';

const still = () => useGame.getState().paused || useGame.getState().briefing;
const alarm = () => { const e = useGame.getState().event; return !!e && EVENTS[e.id].effect === 'alarm'; };

export interface Walker { x: number; z: number; heading: number; moving: boolean; path: Vec2[] }
export const walker = (at: Vec2, heading = Math.PI): Walker => ({ ...at, heading, moving: false, path: [] });

export const goTo = (w: Walker, to: Vec2) => { w.path = findPath(w, to, 0.25, OBSTACLES); };

/** Walk along the path; true once there is nowhere left to go. */
export function stepWalker(w: Walker, speed: number, dt: number): boolean {
  const next = w.path[0];
  w.moving = !!next;
  if (!next) return true;
  const dx = next.x - w.x, dz = next.z - w.z, d = Math.hypot(dx, dz), step = speed * dt;
  if (d <= step) { w.x = next.x; w.z = next.z; w.path.shift(); }
  else { w.x += (dx / d) * step; w.z += (dz / d) * step; }
  if (d > 0.01) w.heading = turn(w.heading, Math.atan2(dx, dz), dt * 10);
  return false;
}

/** A speech bubble that shows one of `lines` (or nothing for -1). */
export function Bubble({ lines, which, y = 2.5 }: { lines: string[]; which: () => number; y?: number }) {
  const group = useRef<Group>(null);
  const mat = useRef<MeshBasicMaterial>(null);
  const textures = useMemo(() => lines.map((l) => textTexture(l, { w: 512, h: 112, bg: '#ffffff', fg: '#1b1440', size: 44, round: true })), [lines]);
  useFrame(() => {
    const i = which();
    group.current!.visible = i >= 0;
    if (i >= 0) mat.current!.map = textures[i % textures.length];
  });
  return (
    <group ref={group} position-y={y} visible={false}>
      <Billboard>
        <mesh renderOrder={4}>
          <planeGeometry args={[2.1, 0.46]} />
          <meshBasicMaterial ref={mat} map={textures[0]} transparent depthTest={false} toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
}

const TRIPS = [
  { spot: { x: -0.4, z: -5.9 }, pose: 'drink' as const, says: 'Chai! ☕' },
  { spot: { x: 2.6, z: -6.4 }, pose: 'talk' as const, says: 'Who made this ticket?' },
  { spot: { x: 6, z: 2.6 }, pose: 'talk' as const, says: 'Leave chahiye 🥺' },
  { spot: { x: 9, z: 5 }, pose: 'sleep' as const, says: 'Power nap 😴' },
  { spot: { x: -6, z: 1 }, pose: 'celebrate' as const, says: 'Bug fixed!!' },
];
const SAYS = TRIPS.map((t) => t.says);

function Coworker({ desk, index }: { desk: (typeof DESKS)[number]; index: number }) {
  const group = useRef<Group>(null);
  const chair = useMemo(() => ({ x: desk.x, z: desk.z + 0.85 }), [desk]);
  const state = useRef({ w: walker(chair), mode: 'work' as 'work' | 'go' | 'there' | 'back', wait: 4 + index * 5, trip: index });
  useFrame((_, raw) => {
    const s = state.current, dt = still() ? 0 : Math.min(raw, 0.1);
    s.wait -= dt;
    if (s.mode === 'work' && s.wait <= 0 && !alarm()) {
      s.trip = (s.trip + 2) % TRIPS.length;
      goTo(s.w, TRIPS[s.trip].spot);
      s.mode = 'go';
    } else if (s.mode === 'go' && stepWalker(s.w, 1.8, dt)) { s.mode = 'there'; s.wait = 3.5; }
    else if (s.mode === 'there' && s.wait <= 0) { goTo(s.w, chair); s.mode = 'back'; }
    else if (s.mode === 'back' && stepWalker(s.w, 1.8, dt)) { s.mode = 'work'; s.wait = 9 + index * 3; s.w.heading = Math.PI; }
    group.current!.position.set(s.w.x, 0, s.w.z);
    group.current!.rotation.y = s.w.heading;
  });
  return (
    <group ref={group}>
      <Humanoid shirt={desk.coworker!} skin={desk.z > 0 ? '#a86f4a' : '#d9a27c'} pose={() => {
        const s = state.current;
        if (s.w.moving) return 'walk';
        if (s.mode === 'there') return TRIPS[s.trip].pose;
        return alarm() ? 'frustrated' : 'type';
      }} />
      <Bubble lines={SAYS} which={() => (state.current.mode === 'there' ? state.current.trip : -1)} />
    </group>
  );
}

const DOG_SPOTS = [{ x: -7, z: 1 }, { x: 0, z: 4.5 }, { x: 8, z: 5 }, { x: 4, z: -0.5 }, { x: -2, z: -4.5 }, { x: -9, z: 7 }];

function Dog() {
  const group = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const state = useRef({ w: walker({ x: 2, z: 5 }, 0), wait: 2, spot: 0 });
  useFrame(({ clock }, raw) => {
    const s = state.current, dt = still() ? 0 : Math.min(raw, 0.1);
    if (stepWalker(s.w, 2.3, dt)) {
      s.wait -= dt;
      if (s.wait <= 0) { s.spot = (s.spot + 1) % DOG_SPOTS.length; goTo(s.w, DOG_SPOTS[s.spot]); s.wait = 3; }
    }
    group.current!.position.set(s.w.x, s.w.moving ? Math.abs(Math.sin(clock.elapsedTime * 14)) * 0.06 : 0, s.w.z);
    group.current!.rotation.y = s.w.heading;
    tail.current!.rotation.z = Math.sin(clock.elapsedTime * 16) * 0.5;
  });
  const box = (size: [number, number, number], at: [number, number, number], color = '#d4a373') => (
    <mesh position={at} castShadow><boxGeometry args={size} /><meshLambertMaterial color={color} /></mesh>
  );
  return (
    <group ref={group}>
      {box([0.3, 0.28, 0.62], [0, 0.32, 0])}
      {box([0.3, 0.28, 0.28], [0, 0.55, 0.38])}
      {box([0.14, 0.12, 0.14], [0, 0.5, 0.56], '#3d2b1f')}
      {[-0.13, 0.13].map((x) => <group key={x}>{box([0.08, 0.18, 0.08], [x, 0.72, 0.34], '#8b5e34')}{box([0.09, 0.2, 0.09], [x * 0.8, 0.1, 0.22])}{box([0.09, 0.2, 0.09], [x * 0.8, 0.1, -0.22])}</group>)}
      <group ref={tail} position={[0, 0.45, -0.3]}>{box([0.07, 0.3, 0.07], [0, 0.13, -0.04], '#8b5e34')}</group>
      <Bubble lines={DOG_LINES} which={() => (!state.current.w.moving && state.current.spot % 2 ? 0 : -1)} y={1.25} />
    </group>
  );
}
const DOG_LINES = ['Bhow! 🐶 Biscuit?'];

const DOOR = { x: 3.5, z: 7.6 };
const DOORSTEP = { x: 2.2, z: 5.6 };
const DELIVERY_LINES = ['BHAIYA! Order! 🛵', 'Phone uthao! 📞'];

function DeliveryGuy() {
  const group = useRef<Group>(null);
  const state = useRef({ w: walker(DOOR), here: false });
  useFrame((_, raw) => {
    const s = state.current, g = useGame.getState(), dt = still() ? 0 : Math.min(raw, 0.1);
    const wanted = g.screen === 'playing' && g.event?.id === 'delivery';
    if (wanted !== s.here) {
      s.here = wanted;
      goTo(s.w, wanted ? DOORSTEP : DOOR);
    }
    const arrived = stepWalker(s.w, 3, dt);
    group.current!.visible = s.here || !arrived;
    group.current!.position.set(s.w.x, 0, s.w.z);
    group.current!.rotation.y = s.w.heading;
  });
  return (
    <group ref={group} visible={false}>
      <Humanoid shirt="#ff7b00" pants="#222" accessory="cap" pose={() => (state.current.w.moving ? 'walk' : 'talk')} />
      <mesh position={[0, 0.85, 0.42]} castShadow><boxGeometry args={[0.5, 0.36, 0.36]} /><meshLambertMaterial color="#c9a227" /></mesh>
      <Bubble lines={DELIVERY_LINES} which={() => Math.floor(performance.now() / 2500) % 2} />
    </group>
  );
}

export function Life() {
  return (
    <>
      {DESKS.filter((d) => d.coworker).map((d, i) => <Coworker key={`${d.x},${d.z}`} desk={d} index={i} />)}
      <Dog />
      <DeliveryGuy />
    </>
  );
}
