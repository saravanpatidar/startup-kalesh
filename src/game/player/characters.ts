import type { TaskCategory } from '../tasks/taskDefs';

export type CharacterId = 'junior' | 'frontend' | 'backend' | 'pm' | 'intern' | 'qa';
export type Accessory = 'none' | 'headset' | 'hood' | 'clipboard' | 'cap' | 'magnifier';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  icon: string;
  moveSpeed: number;
  /** Multiplies mini-game time limits by task type (higher = more forgiving). */
  taskTime: Record<TaskCategory, number>;
  /** Chance a completed task secretly leaves a bug behind. */
  bugChance: number;
  stressMultiplier: number;
  energyMultiplier: number;
  look: { shirt: string; hair: string; glasses?: boolean; accessory: Accessory };
  strength: string;
  weakness: string;
  ability: { name: string; icon: string; cooldown: number; description: string };
  lines: { start: string; success: string[]; fail: string[]; chaos: string[]; tired: string; win: string; lose: string };
}

const even = (n: number): Record<TaskCategory, number> => ({ code: n, css: n, data: n, talk: n, admin: n });

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  junior: {
    id: 'junior', name: 'Junior Developer', icon: '🧑‍💻', moveSpeed: 4.6, taskTime: even(1), bugChance: 0.22, stressMultiplier: 1, energyMultiplier: 1,
    look: { shirt: '#ff4d6d', hair: '#1d1a1a', glasses: true, accessory: 'none' },
    strength: 'Balanced all-rounder', weakness: 'Master of nothing',
    ability: { name: 'Ask a Senior', icon: '🙋', cooldown: 55, description: 'Instantly removes 14 stress.' },
    lines: {
      start: 'First day! What could go wrong?', success: ['It works! I don’t know why.', 'Copy, paste, success.', 'Can this go on my resume?'],
      fail: ['It worked on my machine…', 'Should I tell someone?', 'git blame says… me.'], chaos: ['Is this normal?!', 'They did not teach this in college.'],
      tired: 'Need… chai…', win: 'I survived! Do I get a hike?', lose: 'Back to sending resumes.',
    },
  },
  frontend: {
    id: 'frontend', name: 'Frontend Developer', icon: '🎨', moveSpeed: 4.6, taskTime: { code: 1.35, css: 0.7, data: 0.9, talk: 1, admin: 1 }, bugChance: 0.18, stressMultiplier: 0.92, energyMultiplier: 1,
    look: { shirt: '#4cc9f0', hair: '#7b2cbf', accessory: 'headset' },
    strength: 'Fast coding (+35% time)', weakness: 'CSS bugs (−30% time, extra stress)',
    ability: { name: 'Hot Reload', icon: '♻️', cooldown: 32, description: 'During a task: refills the timer and your lives, −4 stress.' },
    lines: {
      start: 'Who touched my design system?', success: ['Pixel perfect.', 'Ship it. It’s beautiful.', 'Lighthouse score: chef’s kiss.'],
      fail: ['WHY is it 1px off?!', 'z-index: 999999 did nothing.', 'CSS is a personal attack.'], chaos: ['Not now, I’m aligning things.', 'Is this in Figma?'],
      tired: 'My eyes are in dark mode.', win: 'Responsive. Even to chaos.', lose: 'display: none. Goodbye.',
    },
  },
  backend: {
    id: 'backend', name: 'Backend Developer', icon: '🗄️', moveSpeed: 3.8, taskTime: { code: 1.1, css: 0.75, data: 1.55, talk: 0.9, admin: 1 }, bugChance: 0.14, stressMultiplier: 0.95, energyMultiplier: 0.95,
    look: { shirt: '#2a9d8f', hair: '#2b2118', accessory: 'hood' },
    strength: 'Databases and servers (+55% time)', weakness: 'Slow walker, bad at CSS',
    ability: { name: 'Rollback', icon: '⏪', cooldown: 45, description: 'Instantly fixes a server emergency, or the open database/deploy task.' },
    lines: {
      start: 'If the server is up, don’t talk to me.', success: ['200 OK.', 'Indexed. Cached. Done.', 'Query time: 3ms. You’re welcome.'],
      fail: ['Segfault in my soul.', 'Who dropped the table? …Me.', '500. Internal. Server. Error.'], chaos: ['Check the logs.', 'It’s always DNS.'],
      tired: 'Running low on memory.', win: 'Uptime: 100%. Emotionally: 3%.', lose: 'Connection reset by peer.',
    },
  },
  pm: {
    id: 'pm', name: 'Product Manager', icon: '📊', moveSpeed: 4.6, taskTime: { code: 0.72, css: 0.72, data: 0.75, talk: 1.5, admin: 1.6 }, bugChance: 0.3, stressMultiplier: 0.95, energyMultiplier: 1,
    look: { shirt: '#8338ec', hair: '#3b1f0f', accessory: 'clipboard' },
    strength: 'Meetings and tickets (+50% time)', weakness: 'Cannot code (−28% time)',
    ability: { name: 'Delegate', icon: '🫵', cooldown: 40, description: 'Hands your current task to someone else. No energy cost.' },
    lines: {
      start: 'Let’s align on the alignment.', success: ['Great synergy, everyone (me).', 'Moved to Done. Probably.', 'I’ll add that to the roadmap.'],
      fail: ['That was out of scope.', 'Let’s take this offline.', 'Engineering blocked me.'], chaos: ['Can we get a meeting about this?', 'Stay calm and make a deck.'],
      tired: 'I need a sync with my bed.', win: 'Delivered on time. Somebody else built it.', lose: 'I am pivoting… to unemployment.',
    },
  },
  intern: {
    id: 'intern', name: 'Intern', icon: '🐥', moveSpeed: 5.8, taskTime: even(1.05), bugChance: 0.55, stressMultiplier: 0.92, energyMultiplier: 1.1,
    look: { shirt: '#ffbe0b', hair: '#1d1a1a', accessory: 'cap' },
    strength: 'Very fast, little stress', weakness: 'Ships bugs, tires quickly',
    ability: { name: 'Energy Drink', icon: '🥤', cooldown: 25, description: '+30 energy… and one new bug.' },
    lines: {
      start: 'I pushed to main! Is that good?', success: ['Did it! Did it! Did it!', 'ChatGPT and me, dream team.', 'Is this what experience feels like?'],
      fail: ['Oops. Was that production?', 'I only deleted a little bit.', 'Sir, the button was right there.'], chaos: ['So exciting!!', 'Should I film this?'],
      tired: 'Is it nap o’clock?', win: 'Do I get a certificate?!', lose: 'At least the pizza was free.',
    },
  },
  qa: {
    id: 'qa', name: 'QA Tester', icon: '🔍', moveSpeed: 3.8, taskTime: { code: 1.1, css: 1.15, data: 1, talk: 1, admin: 1.1 }, bugChance: 0.03, stressMultiplier: 0.9, energyMultiplier: 0.95,
    look: { shirt: '#3a5a40', hair: '#555555', glasses: true, accessory: 'magnifier' },
    strength: 'Almost never creates bugs', weakness: 'Slow walker',
    ability: { name: 'Sign-off Blocker', icon: '🧪', cooldown: 35, description: '“Not tested yet”: every deadline +12s and closes up to 3 bugs.' },
    lines: {
      start: 'I will find every bug. Every. One.', success: ['Verified. Reluctantly.', 'Passed all 400 cases.', 'No notes. Okay, three notes.'],
      fail: ['Cannot reproduce… my own work.', 'Flaky. It’s flaky.', 'Filing a bug against myself.'], chaos: ['I warned you in the ticket.', 'Told. You. So.'],
      tired: 'Regression in my energy levels.', win: 'Signed off. With conditions.', lose: 'Severity: me. Priority: home.',
    },
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];
