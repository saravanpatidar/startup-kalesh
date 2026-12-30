import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useGame } from './store/gameStore';
import { world } from './game/world';
import './styles.css';

// test hook for the automated browser checks; stripped from production builds
if (import.meta.env.DEV) Object.assign(window, { __kalesh: { useGame, world } });

createRoot(document.getElementById('root')!).render(<App />);
