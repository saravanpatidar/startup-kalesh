/** A chunky low-poly person with procedural poses and cartoon expressions. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { Accessory } from './characters';

export type Pose = 'idle' | 'walk' | 'type' | 'celebrate' | 'frustrated' | 'sleep' | 'talk' | 'drink';

interface Props {
  shirt: string;
  pants?: string;
  hair?: string;
  skin?: string;
  tie?: boolean;
  glasses?: boolean;
  accessory?: Accessory;
  pose: () => Pose;
}

export function Humanoid({ shirt, pants = '#283044', hair = '#1d1a1a', skin = '#c68863', tie, glasses, accessory = 'none', pose }: Props) {
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const mouth = useRef<Mesh>(null);
  const browL = useRef<Mesh>(null);
  const browR = useRef<Mesh>(null);
  const zzz = useRef<Group>(null);
  const cup = useRef<Mesh>(null);
  const phase = useRef(Math.random() * 10);

  useFrame((_, dt) => {
    const p = pose();
    const t = (phase.current += Math.min(dt, 0.05));
    const b = body.current!, h = head.current!, al = armL.current!, ar = armR.current!, ll = legL.current!, lr = legR.current!;
    let bodyY = Math.sin(t * 2.2) * 0.02, bodyTilt = 0, headX = 0, headZ = 0, headY = 0;
    let aLx = 0, aRx = 0, aLz = 0.1, aRz = -0.1, leg = 0, legBend = 0;
    let eyeH = Math.sin(t * 1.3) > 0.985 ? 0.15 : 1, mouthW = 1, mouthH = 1, brow = 0;
    // fidgets while waiting: look around, then stretch
    if (p === 'idle') {
      headY = Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.23)) * 0.6;
      if (t % 11 > 9.6) { aLz = 2.4; aRz = -2.4; headX = -0.2; eyeH = 0.2; mouthH = 3; }
    }

    if (p === 'walk') {
      const s = Math.sin(t * 11);
      aLx = s * 0.8; aRx = -s * 0.8; leg = s * 0.7; headZ = s * 0.05; bodyY = Math.abs(Math.cos(t * 11)) * 0.07; bodyTilt = 0.08;
    } else if (p === 'type') {
      bodyY = -0.22; legBend = -1.45; bodyTilt = 0.1; headX = 0.12;
      aLx = -1.25 + Math.sin(t * 22) * 0.14; aRx = -1.25 + Math.sin(t * 22 + 2) * 0.14;
    } else if (p === 'celebrate') {
      bodyY = Math.abs(Math.sin(t * 8)) * 0.35;
      aLz = 2.6 + Math.sin(t * 16) * 0.2; aRz = -aLz; eyeH = 0.35; mouthW = 1.8; mouthH = 3; brow = -0.25;
    } else if (p === 'frustrated') {
      headY = Math.sin(t * 18) * 0.35; headX = 0.15; aLz = 2.3; aRz = -2.3; aLx = -0.5; aRx = -0.5;
      bodyY = Math.abs(Math.sin(t * 14)) * 0.04; mouthW = 1.4; mouthH = 3.5; brow = 0.45;
    } else if (p === 'sleep') {
      bodyY = -0.2; legBend = -1.45; bodyTilt = 0.35; headX = 0.45; headZ = 0.3 + Math.sin(t * 1.5) * 0.06; eyeH = 0.1; mouthH = 2.5; mouthW = 0.6;
    } else if (p === 'drink') {
      aRx = -2.1; aRz = -0.1; headX = -0.3; eyeH = 0.2; mouthH = 2; brow = -0.2;
    } else if (p === 'talk') {
      aRx = -0.9 + Math.sin(t * 6) * 0.3; mouthH = 1 + Math.abs(Math.sin(t * 10)) * 3; brow = 0.15;
    }

    const k = 1 - Math.exp(-dt * 18);
    const ease = (cur: number, to: number) => cur + (to - cur) * k;
    b.position.y = ease(b.position.y, bodyY);
    b.rotation.x = ease(b.rotation.x, bodyTilt);
    h.rotation.set(ease(h.rotation.x, headX), ease(h.rotation.y, headY), ease(h.rotation.z, headZ));
    al.rotation.set(ease(al.rotation.x, aLx), 0, ease(al.rotation.z, -aLz));
    ar.rotation.set(ease(ar.rotation.x, aRx), 0, ease(ar.rotation.z, -aRz));
    ll.rotation.x = ease(ll.rotation.x, legBend || leg);
    lr.rotation.x = ease(lr.rotation.x, legBend || -leg);
    ll.position.y = lr.position.y = 0.55 + b.position.y;
    eyes.current!.scale.y = eyeH;
    mouth.current!.scale.set(mouthW, mouthH, 1);
    browL.current!.rotation.z = -brow;
    browR.current!.rotation.z = brow;
    cup.current!.visible = p === 'drink';
    // a little hop-and-spin when things go well
    b.rotation.y = ease(b.rotation.y, p === 'celebrate' ? Math.sin(t * 8) * 0.5 : 0);
    zzz.current!.visible = p === 'sleep';
    zzz.current!.position.y = 2.1 + ((t * 0.4) % 0.5);
  });

  const limb = (color: string, size: [number, number, number], y: number) => (
    <mesh position={[0, y, 0]} castShadow>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );

  return (
    <group>
      <group ref={legL} position={[-0.15, 0.55, 0]}>{limb(pants, [0.22, 0.55, 0.24], -0.27)}</group>
      <group ref={legR} position={[0.15, 0.55, 0]}>{limb(pants, [0.22, 0.55, 0.24], -0.27)}</group>
      <group ref={body}>
        {limb(shirt, [0.62, 0.62, 0.36], 0.86)}
        {tie && (
          <mesh position={[0, 0.9, 0.19]}>
            <boxGeometry args={[0.1, 0.45, 0.02]} />
            <meshLambertMaterial color="#d00000" />
          </mesh>
        )}
        <group ref={armL} position={[-0.4, 1.12, 0]}>{limb(shirt, [0.16, 0.34, 0.18], -0.13)}{limb(skin, [0.14, 0.26, 0.15], -0.43)}</group>
        <group ref={armR} position={[0.4, 1.12, 0]}>
          {limb(shirt, [0.16, 0.34, 0.18], -0.13)}{limb(skin, [0.14, 0.26, 0.15], -0.43)}
          <mesh ref={cup} position={[0, -0.62, 0.08]} visible={false}>
            <cylinderGeometry args={[0.09, 0.07, 0.18, 8]} />
            <meshLambertMaterial color="#ffffff" />
          </mesh>
        </group>
        {accessory === 'hood' && <mesh position={[0, 1.2, -0.25]}><boxGeometry args={[0.5, 0.3, 0.16]} /><meshLambertMaterial color={shirt} /></mesh>}
        {accessory === 'clipboard' && <mesh position={[-0.2, 0.82, 0.22]} rotation-z={0.2}><boxGeometry args={[0.28, 0.36, 0.04]} /><meshLambertMaterial color="#f1faee" /></mesh>}
        {accessory === 'magnifier' && (
          <group position={[0.14, 0.92, 0.22]}>
            <mesh><torusGeometry args={[0.11, 0.025, 6, 14]} /><meshBasicMaterial color="#ffd166" /></mesh>
            <mesh position={[0.11, -0.13, 0]} rotation-z={0.7}><boxGeometry args={[0.04, 0.15, 0.04]} /><meshBasicMaterial color="#ffd166" /></mesh>
          </group>
        )}
        <group ref={head} position={[0, 1.2, 0]}>
          {limb(skin, [0.6, 0.56, 0.52], 0.3)}
          {limb(hair, [0.66, 0.18, 0.58], 0.62)}
          <mesh position={[0, 0.42, -0.25]}>
            <boxGeometry args={[0.66, 0.34, 0.1]} />
            <meshLambertMaterial color={hair} />
          </mesh>
          {accessory === 'headset' && (
            <>
              <mesh position={[0, 0.58, 0]}><torusGeometry args={[0.36, 0.035, 6, 14, Math.PI]} /><meshLambertMaterial color="#222" /></mesh>
              {[-0.36, 0.36].map((x) => <mesh key={x} position={[x, 0.34, 0]}><boxGeometry args={[0.1, 0.24, 0.2]} /><meshLambertMaterial color="#f72585" /></mesh>)}
            </>
          )}
          {accessory === 'cap' && (
            <>
              <mesh position={[0, 0.75, 0]}><boxGeometry args={[0.66, 0.14, 0.58]} /><meshLambertMaterial color="#d00000" /></mesh>
              <mesh position={[0, 0.7, 0.4]}><boxGeometry args={[0.5, 0.05, 0.24]} /><meshLambertMaterial color="#d00000" /></mesh>
            </>
          )}
          <group ref={eyes} position={[0, 0.33, 0.265]}>
            {[-0.13, 0.13].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <boxGeometry args={[0.08, 0.11, 0.02]} />
                <meshBasicMaterial color="#111" />
              </mesh>
            ))}
          </group>
          <mesh ref={browL} position={[-0.13, 0.45, 0.268]}>
            <boxGeometry args={[0.15, 0.035, 0.02]} />
            <meshBasicMaterial color="#111" />
          </mesh>
          <mesh ref={browR} position={[0.13, 0.45, 0.268]}>
            <boxGeometry args={[0.15, 0.035, 0.02]} />
            <meshBasicMaterial color="#111" />
          </mesh>
          <mesh ref={mouth} position={[0, 0.16, 0.265]}>
            <boxGeometry args={[0.16, 0.035, 0.02]} />
            <meshBasicMaterial color="#5a1620" />
          </mesh>
          {glasses && [-0.13, 0.13].map((x) => (
            <mesh key={x} position={[x, 0.33, 0.29]}>
              <torusGeometry args={[0.1, 0.014, 4, 12]} />
              <meshBasicMaterial color="#222" />
            </mesh>
          ))}
        </group>
      </group>
      <group ref={zzz} visible={false}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0.3 + i * 0.22, i * 0.22, 0]} rotation={[0, 0, 0.4]}>
            <torusGeometry args={[0.05 + i * 0.03, 0.018, 4, 3]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
    </group>
  );
}
