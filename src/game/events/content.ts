/** Writing for events and mini-games. */
export const MERGE_CONFLICTS = [
  { ours: 'const total = price * qty;', theirs: 'const total = price + qty;', good: 'const total = price * qty;', bad: ['const total = price + qty;', 'const total = price * qty + price + qty;'] },
  { ours: 'if (user && user.isAdmin) {', theirs: 'if (user.isAdmin || true) {', good: 'if (user && user.isAdmin) {', bad: ['if (user.isAdmin || true) {', 'if (true) { // TODO: security later'] },
  { ours: 'await saveOrder(order);', theirs: 'saveOrder(order); // yolo', good: 'await saveOrder(order);', bad: ['saveOrder(order); // yolo', 'await saveOrder(order);\nsaveOrder(order);'] },
  { ours: 'return items.length > 0;', theirs: 'return items.length >= 0;', good: 'return items.length > 0;', bad: ['return items.length >= 0;', '<<<<<<< HEAD\nreturn maybe;'] },
];

export const MANAGER_LINES = [
  {
    ask: 'Quick sync! Where are we on that thing?',
    replies: [
      { text: '"On track. I will share an update by 5."', stress: -6, score: 80, salary: 500, result: 'Manager is soothed. Suspiciously soothed.', good: true },
      { text: '"Which thing?"', stress: 14, score: 0, salary: -300, result: '"We need to talk about ownership."', good: false },
      { text: '"Almost done!" (not started)', stress: 4, score: 30, salary: 0, result: 'Bought time. Created future pain.', good: true, bug: 1 },
    ],
  },
  {
    ask: 'Can we ship it today? Just a small change.',
    replies: [
      { text: '"Sure, the whole app by lunch!"', stress: 15, score: 0, salary: 200, result: 'You have promised the impossible.', good: false },
      { text: '"Small version today, rest tomorrow?"', stress: -5, score: 100, salary: 600, result: 'Scope negotiated. Legend behaviour.', good: true },
      { text: '*pretend to be on a call*', stress: 7, score: 10, salary: 0, result: 'Manager waits. And waits. Awkwardly.', good: false },
    ],
  },
  {
    ask: 'We are like a family here. Free this weekend?',
    replies: [
      { text: '"Family also respects weekends, right?"', stress: -8, score: 90, salary: -200, result: 'Boundaries! HR is stunned.', good: true },
      { text: '"Yes sir, anything sir!"', stress: 13, score: 20, salary: 800, result: 'Goodbye, Saturday.', good: false },
      { text: '"Let me check and get back."', stress: -2, score: 60, salary: 0, result: 'The ancient art of never getting back.', good: true },
    ],
  },
];

export const HR_POLICY = [
  '1. The office is now “flexible”. You may flex between 9 AM and 9 PM.',
  '2. Casual Friday is moved to the second Tuesday of months ending in Q.',
  '3. Unlimited leaves are unlimited to apply for. Approval is limited.',
  '4. Free snacks are free. Only one biscuit per employee per sprint.',
  '5. Please do not reply-all to say “please do not reply-all”.',
  '6. Work from home is permitted if your home is this office.',
  '7. Appraisals are on the way. They have been on the way since 2023.',
  '8. The AC remote is now a Level 6 responsibility.',
  '9. Laughing at this policy counts as acknowledging it.',
];

/** Each status update is listed in its correct order. */
export const UPDATES = [
  ['Yesterday', 'I fixed the login,', 'today I test it,', 'no blockers', 'except you.'],
  ['The API', 'is ready,', 'the UI is pending,', 'ETA is', 'Thursday.'],
  ['I found the bug,', 'wrote a fix,', 'raised the PR,', 'and now', 'I wait.'],
];

export const FEATURES = ['Dark mode', 'AI chatbot', 'UPI payments', 'Login', 'Confetti', 'Blockchain', 'Export to Excel', 'Voice search', 'Referral code', 'Push alerts'];

export const AUTHORS = ['ravi', 'sneha', 'kabir', 'you-know-who', 'intern', 'bot'];
export const COMMITS = ['small fix', 'final', 'final v2', 'refactor everything', 'typo', 'WIP', 'pls work', 'update config', 'merge main', 'remove console.log', 'hotfix', 'asdf'];

export const BUZZWORDS = ['SYNERGY', 'AI-FIRST', 'DISRUPT', 'PIVOT', '10X', 'BLOCKCHAIN', 'HUSTLE', 'MOONSHOT'];
export const PLAIN_WORDS = ['salary', 'weekend', 'hike', 'holiday', 'budget', 'bonus', 'leave', 'lunch', 'refund', 'sleep'];

export const CABLES = [
  { name: 'LAN', color: '#4cc9f0' }, { name: 'HDMI', color: '#ff4d6d' }, { name: 'POWER', color: '#ffd166' },
  { name: 'USB', color: '#80ed99' }, { name: 'FIBRE', color: '#c77dff' },
];

/** Each round: the clip he shouts, a subtitle, the reply that calms him and two that do not. */
export const DELIVERY = [
  { clip: 'ev_delivery', shout: 'Aadhe ghante se neeche khada hoon!', good: '“Sorry bhaiya, 2 minute, aa raha hoon 🙏”', bad: ['“Toh khade raho.”', '“Kaunsa order? Main toh diet pe hoon.”'] },
  { clip: 'dl2', shout: 'Lift band hai! Paanch maale!', good: '“Main neeche aata hoon, aap ruko.”', bad: ['“Seedhi se health banegi.”', '“Drone se bhej do.”'] },
  { clip: 'dl3', shout: 'Five star doge na? Warna biryani meri!', good: '“Five star pakka, aur thanda paani bhi!”', bad: ['“Pehle biryani, phir sochenge.”', '“Do star. Raita kahan hai?”'] },
];
