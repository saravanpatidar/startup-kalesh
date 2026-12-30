/** The day passes over the shift, and emergencies recolour the office. */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, type DirectionalLight, type HemisphereLight, type PointLight } from 'three';
import { useGame } from '../../store/gameStore';
import { EVENTS } from '../events/eventDefs';
import { CONFIG } from '../systems/config';

const SKY = ['#fff4e6', '#ffd9a0', '#b9c2ff'].map((c) => new Color(c));
const SUN = ['#ffffff', '#ffb56b', '#a9a9ff'].map((c) => new Color(c));
const TINT = { alarm: new Color('#ff5566'), dark: new Color('#7a3344'), glitch: new Color('#556070'), gold: new Color('#ffd76a'), purple: new Color('#c9a0ff') };
const DIM = { alarm: 1.5, dark: 0.9, glitch: 0.8, gold: 2, purple: 1.6 };

export function Lighting({ shadows }: { shadows: boolean }) {
  const hemi = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const neonA = useRef<PointLight>(null);
  const neonB = useRef<PointLight>(null);
  const want = useRef(new Color());

  useFrame(({ clock }, dt) => {
    const s = useGame.getState();
    const day = s.screen === 'start' ? 0 : (s.elapsed / CONFIG.shiftSeconds) * 2;
    const i = Math.min(1, Math.floor(day));
    const effect = s.screen === 'playing' && s.event ? EVENTS[s.event.id].effect : 'none';
    const k = 1 - Math.exp(-dt * 4);
    want.current.lerpColors(SKY[i], SKY[i + 1], day - i);
    if (effect !== 'none') want.current.copy(TINT[effect]);
    hemi.current!.color.lerp(want.current, k);
    hemi.current!.intensity += ((effect === 'none' ? 1.9 - day * 0.15 : DIM[effect]) - hemi.current!.intensity) * k;
    want.current.lerpColors(SUN[i], SUN[i + 1], day - i);
    sun.current!.color.lerp(want.current, k);
    // neon gets brighter as evening falls
    const pulse = 1 + Math.sin(clock.elapsedTime * 2) * 0.15;
    neonA.current!.intensity = (12 + day * 10) * pulse;
    neonB.current!.intensity = (12 + day * 10) * (2 - pulse);
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#fff4e6', '#5a4b9a', 1.9]} />
      <directionalLight
        ref={sun} position={[6, 14, 7]} intensity={1.5} castShadow={shadows}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14}
        shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.001}
      />
      <pointLight ref={neonA} position={[-7.5, 2.4, -5]} color="#c77dff" distance={9} />
      <pointLight ref={neonB} position={[8, 2.4, -4.5]} color="#4cc9f0" distance={9} />
    </>
  );
}
