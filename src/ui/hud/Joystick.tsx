import { useEffect, useRef, useState } from 'react';
import { joystick } from '../../game/player/input';

const RADIUS = 52;

export function Joystick() {
  const id = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const release = () => {
    id.current = null;
    joystick.x = joystick.y = 0;
    setKnob({ x: 0, y: 0 });
  };
  useEffect(() => release, []);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== id.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / RADIUS;
    let y = (e.clientY - r.top - r.height / 2) / RADIUS;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    joystick.x = x;
    joystick.y = y;
    setKnob({ x: x * RADIUS, y: y * RADIUS });
  };

  return (
    <div
      className="joystick" data-testid="joystick"
      onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
    >
      <div style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
