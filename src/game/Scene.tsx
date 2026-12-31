import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, PerformanceMonitor } from '@react-three/drei';
import type { Group, Mesh, MeshBasicMaterial, PointLight, CanvasTexture } from 'three';
import { Office } from './environment/Office';
import { CameraRig } from './environment/CameraRig';
import { Player, turn } from './player/Player';
import { Humanoid, type Pose } from './player/Humanoid';
import { MANAGER_HOME, OBSTACLES, STATIONS, type StationId } from './environment/layout';
import { findPath, type Vec2 } from './physics/collision';
import { world } from './world';
import { useGame, type PowerUp } from '../store/gameStore';
import { useSettings } from '../store/settingsStore';
import { taskById } from './tasks/taskDefs';
import { textTexture } from '../utils/textures';
import { EVENTS } from './events/eventDefs';
import { Lighting } from './environment/Lighting';
import { Bubble, Life } from './Life';
import { Particles } from './environment/Particles';

const game = () => useGame.getState();

function playerMood(): Pose | null {
  const s = game();
  if (s.screen === 'start') return null;
  const outcome = s.outcome ?? s.result?.outcome;
  if (outcome) return outcome === 'victory' ? 'celebrate' : outcome === 'burnout' ? 'frustrated' : 'sleep';
  if (s.reaction) return s.reaction.pose;
  if (s.active) {
    const q = s.queue.find((t) => t.uid === s.active!.uid);
    const station = q && taskById(q.defId).station;
    return station === 'meeting' || station === 'hr' ? 'talk' : 'type';
  }
  if (s.energy < 15 && !world.player.moving) return 'sleep';
  return null;
}

const frozen = () => {
  const s = game();
  return s.screen !== 'playing' || s.paused || !!s.outcome || !!s.active || s.event?.phase === 'popup';
};

/** Sit the player on their own chair while typing at their desk. */
function SitAtDesk() {
  useFrame(() => {
    const s = game();
    const q = s.active && s.queue.find((t) => t.uid === s.active!.uid);
    if (q && taskById(q.defId).station === 'desk') {
      Object.assign(world.player, { x: STATIONS.desk.spot.x, z: 2.4, heading: Math.PI, moving: false });
    }
  });
  return null;
}

const ROUNDS = [MANAGER_HOME, { x: 1, z: 3.6 }, { x: 4, z: -0.3 }, { x: -2, z: -4.3 }, { x: -6, z: 0.6 }];
const BOSS_LINES = ['Hmm… 🤨', 'Kaam chal raha hai?', 'Deadline kal hai!', 'Phone side mein rakho', 'Very good. Do more.'];

function Manager() {
  const group = useRef<Group>(null);
  const bang = useRef<Group>(null);
  const path = useRef<Vec2[]>([]);
  const repath = useRef(0);
  const patrol = useRef({ i: 0, wait: 6, walking: false });
  const tex = useMemo(() => textTexture('❗', { w: 128, h: 128, bg: '#ffd166', size: 80, round: true }), []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = game();
    const m = world.manager;
    const summoned = s.screen === 'playing' && !!s.event && !!EVENTS[s.event.id].walker;
    m.moving = false;
    if (!s.paused) {
      const p = patrol.current;
      if (!summoned && !p.walking && (p.wait -= dt) <= 0) { p.i = (p.i + 1) % ROUNDS.length; p.walking = true; path.current = []; }
      const target = summoned ? world.player : ROUNDS[p.i];
      const stopAt = summoned ? 1.4 : 0.15;
      if (Math.hypot(target.x - m.x, target.z - m.z) > stopAt) {
        repath.current -= dt;
        if (repath.current <= 0 || !path.current.length) {
          path.current = findPath(m, target, 0.25, OBSTACLES);
          repath.current = 0.5;
        }
        const next = path.current[0];
        if (next) {
          const dx = next.x - m.x, dz = next.z - m.z;
          const d = Math.hypot(dx, dz);
          const step = (summoned ? 4.2 : 1.7) * dt;
          if (d <= step) { m.x = next.x; m.z = next.z; path.current.shift(); }
          else { m.x += (dx / d) * step; m.z += (dz / d) * step; }
          if (d > 0.01) m.heading = turn(m.heading, Math.atan2(dx, dz), dt * 10);
          m.moving = true;
        }
      } else if (!summoned) {
        if (p.walking) { p.walking = false; p.wait = 4; }
      } else {
        m.heading = turn(m.heading, Math.atan2(world.player.x - m.x, world.player.z - m.z), dt * 10);
      }
    }
    group.current!.position.set(m.x, 0, m.z);
    group.current!.rotation.y = m.heading;
    bang.current!.visible = summoned;
    bang.current!.position.y = 2.6 + Math.sin(clock.elapsedTime * 8) * 0.1;
  });

  return (
    <group ref={group} scale={1.08}>
      <Humanoid shirt="#f8f9fa" pants="#3a3a3a" hair="#555" tie glasses pose={() => (world.manager.moving ? 'walk' : game().event && EVENTS[game().event!.id].walker ? 'talk' : 'idle')} />
      <Bubble lines={BOSS_LINES} which={() => (!world.manager.moving && game().screen === 'playing' && !game().event ? patrol.current.i : -1)} />
      <Billboard ref={bang}>
        <mesh>
          <planeGeometry args={[0.6, 0.6]} />
          <meshBasicMaterial map={tex} transparent toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
}

/** Floating icons over stations that need attention, plus a guide arrow. */
function Markers() {
  const textures = useMemo(() => {
    const out = {} as Record<StationId | 'alarm', CanvasTexture>;
    for (const s of Object.values(STATIONS)) out[s.id] = textTexture(s.icon, { w: 128, h: 128, bg: s.color, size: 72, round: true });
    out.alarm = textTexture('🚨', { w: 128, h: 128, bg: '#ef233c', size: 72, round: true });
    return out;
  }, []);
  const refs = useRef<Partial<Record<StationId, Group>>>({});
  const icons = useRef<Partial<Record<StationId, MeshBasicMaterial>>>({});
  const arrow = useRef<Group>(null);

  useFrame(({ clock }) => {
    const s = game();
    const playing = s.screen === 'playing' && !s.outcome;
    const t = clock.elapsedTime;
    // the station an emergency is calling you to, if any
    const urgent = playing && s.event ? EVENTS[s.event.id].station : undefined;
    const wanted = new Set(s.queue.map((q) => taskById(q.defId).station));
    for (const st of Object.values(STATIONS)) {
      const g = refs.current[st.id];
      if (!g) continue;
      const hot = urgent === st.id;
      // no icon over the player's head while they are using that station
      g.visible = playing && !(s.active && s.near === st.id) && (wanted.has(st.id) || hot || (st.id === 'coffee' && s.energy < 45));
      g.position.y = 2.2 + Math.sin(t * 3 + st.spot.x) * 0.12;
      g.scale.setScalar(hot ? 1.3 + Math.sin(t * 12) * 0.2 : s.near === st.id ? 1.3 : 1);
      const mat = icons.current[st.id];
      if (mat) mat.map = hot ? textures.alarm : textures[st.id];
    }
    const target: StationId | undefined = urgent ?? (s.queue[0] ? taskById(s.queue[0].defId).station : undefined);
    const a = arrow.current!;
    a.visible = playing && !!target && !s.active;
    if (a.visible) {
      const spot = STATIONS[target!].spot;
      const dx = spot.x - world.player.x, dz = spot.z - world.player.z;
      a.visible = Math.hypot(dx, dz) > 1.6;
      a.position.set(world.player.x, 0.07, world.player.z);
      a.rotation.y = Math.atan2(dx, dz);
    }
  });

  return (
    <>
      {Object.values(STATIONS).map((s) => (
        <group key={s.id} position={[s.spot.x, 0, s.spot.z]}>
          <group ref={(g) => { refs.current[s.id] = g ?? undefined; }} visible={false}>
            <Billboard>
              <mesh renderOrder={5}>
                <planeGeometry args={[0.75, 0.75]} />
                <meshBasicMaterial ref={(m) => { icons.current[s.id] = m ?? undefined; }} map={textures[s.id]} transparent depthTest={false} toneMapped={false} />
              </mesh>
            </Billboard>
          </group>
          <mesh rotation-x={-Math.PI / 2} position-y={0.035}>
            <ringGeometry args={[0.5, 0.6, 32]} />
            <meshBasicMaterial color={s.color} transparent opacity={0.85} />
          </mesh>
        </group>
      ))}
      <group ref={arrow} visible={false}>
        <mesh position={[0, 0, 1]} rotation-x={Math.PI / 2}>
          <coneGeometry args={[0.22, 0.45, 3]} />
          <meshBasicMaterial color="#ffd166" />
        </mesh>
      </group>
    </>
  );
}

function PowerUpMesh({ p }: { p: PowerUp }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current!.rotation.y = clock.elapsedTime * 2;
    ref.current!.position.y = 0.75 + Math.sin(clock.elapsedTime * 3 + p.uid) * 0.15;
  });
  const color = p.type === 'coffee' ? '#ffffff' : p.type === 'stack' ? '#f48024' : '#8338ec';
  return (
    <group position={[p.x, 0, p.z]}>
      <group ref={ref}>
        {p.type === 'coffee' && (
          <>
            <mesh><cylinderGeometry args={[0.24, 0.18, 0.42, 12]} /><meshLambertMaterial color={color} /></mesh>
            <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.21, 0.21, 0.02, 12]} /><meshBasicMaterial color="#6f4e37" /></mesh>
            <mesh position={[0.27, 0, 0]}><torusGeometry args={[0.11, 0.035, 6, 12]} /><meshLambertMaterial color={color} /></mesh>
          </>
        )}
        {p.type === 'stack' && [0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[i * 0.025, -0.2 + i * 0.14, 0]} rotation-z={i * 0.09}>
            <boxGeometry args={[0.52, 0.08, 0.32]} />
            <meshLambertMaterial color={i ? color : '#bcbbbb'} />
          </mesh>
        ))}
        {p.type === 'headphones' && (
          <>
            <mesh><torusGeometry args={[0.28, 0.05, 8, 16, Math.PI]} /><meshLambertMaterial color={color} /></mesh>
            {[-0.28, 0.28].map((x) => (
              <mesh key={x} position={[x, -0.04, 0]}><boxGeometry args={[0.14, 0.26, 0.2]} /><meshLambertMaterial color="#c77dff" /></mesh>
            ))}
          </>
        )}
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04}>
        <circleGeometry args={[0.45, 20]} />
        <meshBasicMaterial color={p.type === 'coffee' ? '#ffb703' : color} transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

function PowerUps() {
  // re-render only when the set of pickups changes, not on every ttl tick
  const ids = useGame((s) => s.powerups.map((p) => p.uid).join());
  const list = useMemo(() => game().powerups, [ids]);
  return <>{list.map((p) => <PowerUpMesh key={p.uid} p={p} />)}</>;
}

function ServerAlarm() {
  const light = useRef<PointLight>(null);
  const beacon = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const ev = game().event;
    const on = !!ev && EVENTS[ev.id].station === 'server';
    const pulse = (Math.sin(clock.elapsedTime * 9) + 1) / 2;
    light.current!.intensity = on ? pulse * 40 : 0;
    beacon.current!.rotation.y = clock.elapsedTime * 6;
    (beacon.current!.material as MeshBasicMaterial).color.set(on ? (pulse > 0.5 ? '#ff0022' : '#660011') : '#2a9d5f');
  });
  return (
    <>
      <pointLight ref={light} position={[7.4, 2.5, -4.5]} color="#ff1133" distance={14} intensity={0} />
      <mesh ref={beacon} position={[7.4, 2.34, -6.6]}>
        <boxGeometry args={[0.5, 0.22, 0.2]} />
        <meshBasicMaterial color="#2a9d5f" toneMapped={false} />
      </mesh>
    </>
  );
}

export function Scene() {
  const shadows = useSettings((s) => s.shadows);
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio, 1.75));
  return (
    <Canvas key={String(shadows)} shadows={shadows ? 'percentage' : false} dpr={dpr} camera={{ fov: 45, position: [0, 14, 14] }}>
      <color attach="background" args={['#1b1440']} />
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Lighting shadows={shadows} />
      <Office />
      <Life />
      <SitAtDesk />
      <Player frozen={frozen} mood={playerMood} />
      <Manager />
      <Markers />
      <PowerUps />
      <ServerAlarm />
      <Particles />
      <CameraRig
        overview={() => game().screen === 'start'}
        shake={() => {
          const s = game();
          if (!useSettings.getState().shake || s.paused || !s.event) return 0;
          const effect = EVENTS[s.event.id].effect;
          return effect === 'alarm' || effect === 'dark' ? 0.06 : 0;
        }}
        closeup={() => !!game().outcome || game().screen === 'results'}
      />
    </Canvas>
  );
}
