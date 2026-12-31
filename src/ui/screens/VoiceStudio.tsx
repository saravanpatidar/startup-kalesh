/** Record real human voices over the robot ones, one line at a time. */
import { useRef, useState } from 'react';
import LINES from '../../audio/lines.json';
import { saveRecording, useRecordings } from '../../audio/recordings';
import { preview } from '../../audio/voice';

const MAX_MS = 8000;

export function VoiceStudio({ onBack }: { onBack: () => void }) {
  const clips = useRecordings((s) => s.clips);
  const [recording, setRecording] = useState<string | null>(null);
  const [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);

  const stop = () => { if (recorder.current?.state === 'recording') recorder.current.stop(); };

  async function record(key: string) {
    if (recording) return stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(null);
        const reader = new FileReader();
        reader.onload = () => void saveRecording(key, reader.result as string);
        reader.readAsDataURL(new Blob(parts, { type: rec.mimeType }));
      };
      recorder.current = rec;
      rec.start();
      setRecording(key);
      setError('');
      window.setTimeout(() => { if (recorder.current === rec) stop(); }, MAX_MS);
    } catch {
      setError('Microphone not available. Allow it in the browser and try again.');
    }
  }

  function savePack() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(clips)], { type: 'application/json' }));
    a.download = 'kalesh-voices.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const count = Object.keys(clips).length;
  return (
    <div className="panel studio">
      <h2>🎙️ Your voices</h2>
      <p>Press 🎤, shout the line with full drama, press ⏹. Your voice replaces the robot.</p>
      {error && <p role="alert"><b>{error}</b></p>}
      <ul>
        {Object.entries(LINES).map(([key, [, , caption]]) => (
          <li key={key}>
            <span>{caption}</span>
            <button className="chip" data-testid={`rec-${key}`} disabled={!!recording && recording !== key} onClick={() => void record(key)}>{recording === key ? '⏹ Stop' : '🎤'}</button>
            <button className="chip" aria-label="Play" onClick={() => preview(key)}>▶</button>
            {clips[key] && <button className="chip" data-testid={`del-${key}`} aria-label="Delete my recording" onClick={() => void saveRecording(key, null)}>✅ 🗑</button>}
          </li>
        ))}
      </ul>
      {count > 0 && <button className="btn" data-testid="save-pack" onClick={savePack}>💾 Save voice pack ({count})</button>}
      <button className="btn big" onClick={() => { stop(); onBack(); }}>Done</button>
    </div>
  );
}
