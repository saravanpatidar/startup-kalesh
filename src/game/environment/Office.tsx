import { useMemo } from 'react';
import { MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { buildGlow, buildSolid, GLASS_PANES } from './buildOffice';
import { textTexture } from '../../utils/textures';

const solidMat = new MeshLambertMaterial({ vertexColors: true });
const glowMat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });

function Sign({ text, pos, width, bg, rotY = 0 }: { text: string; pos: [number, number, number]; width: number; bg: string; rotY?: number }) {
  const tex = useMemo(() => textTexture(text, { w: 512, h: 112, bg, size: 58 }), [text, bg]);
  return (
    <mesh position={pos} rotation-y={rotY}>
      <planeGeometry args={[width, width * (112 / 512)]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

export function Office() {
  const solid = useMemo(buildSolid, []);
  const glow = useMemo(buildGlow, []);
  return (
    <group>
      <mesh geometry={solid} material={solidMat} castShadow receiveShadow />
      <mesh geometry={glow} material={glowMat} />
      {GLASS_PANES.map((g, i) => (
        <mesh key={i} position={g.pos}>
          <boxGeometry args={g.size} />
          <meshBasicMaterial color="#bde0fe" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      ))}
      <Sign text="STARTUP KALESH" pos={[-2.6, 2.3, -7.96]} width={3.6} bg="#ff4d6d" />
      <Sign text="MEETING ROOM" pos={[-7.6, 2.62, -7.96]} width={2.4} bg="#7b2cbf" />
      <Sign text="SERVER ROOM" pos={[7.4, 2.6, -7.96]} width={2.4} bg="#1b7f5c" />
      <Sign text="CHAI & COFFEE" pos={[0.1, 2.3, -7.96]} width={1.6} bg="#9c6644" />
      <Sign text="SPRINT 47" pos={[2.6, 2.45, -7.9]} width={1.5} bg="#e76f51" />
      <Sign text="HR" rotY={Math.PI} pos={[7, 0.55, 3.57]} width={1.4} bg="#9d4edd" />
      <Sign text="MANAGER" rotY={Math.PI} pos={[-8.6, 0.55, 5.19]} width={1.6} bg="#3a5a40" />
    </group>
  );
}
