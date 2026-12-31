/** A big silly reaction whenever something goes right or wrong. */
import { useEffect, useState } from 'react';
import { onSfx } from '../utils/bus';

const GOOD = [['SHABASH!', '🎉'], ['JHAKAAS!', '😎'], ['KYA BAAT!', '🔥'], ['ZABARDAST!', '💃']];
const BAD = [['ARRE NO!', '🤦'], ['GADBAD!', '💥'], ['HO GAYA KAAND', '🙈'], ['PAKDE GAYE!', '😬']];

export function Stamp() {
  const [stamp, setStamp] = useState<{ text: string; icon: string; good: boolean; key: number } | null>(null);
  useEffect(() => {
    let hide = 0;
    let key = 0;
    const off = onSfx((s) => {
      if (s !== 'success' && s !== 'fail') return;
      const list = s === 'success' ? GOOD : BAD;
      const [text, icon] = list[key % list.length];
      setStamp({ text, icon, good: s === 'success', key: ++key });
      clearTimeout(hide);
      hide = window.setTimeout(() => setStamp(null), 1100);
    });
    return () => { off(); clearTimeout(hide); };
  }, []);
  if (!stamp) return null;
  return (
    <div key={stamp.key} className={`stamp ${stamp.good ? 'good' : 'bad'}`} data-testid="stamp" aria-hidden>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} style={{ ['--a' as string]: `${i * 45}deg` }}>{stamp.icon}</i>)}
      <b>{stamp.text}</b>
    </div>
  );
}
