import type { WaveDef } from './types';

/** Grupy w fali idą po kolei. Liczby są punktem startowym do strojenia. */
export const waves: WaveDef[] = [
  {
    groups: [{ enemyId: 'runner', count: 6, gap: 0.8 }],
    delayAfter: 5,
  },
  {
    groups: [{ enemyId: 'runner', count: 8, gap: 0.55 }],
    delayAfter: 5,
  },
  {
    groups: [
      { enemyId: 'swarm', count: 10, gap: 0.35 },
      { enemyId: 'runner', count: 4, gap: 0.6 },
    ],
    delayAfter: 6,
  },
  {
    groups: [
      { enemyId: 'runner', count: 6, gap: 0.5 },
      { enemyId: 'brute', count: 2, gap: 1.4 },
    ],
    delayAfter: 6,
  },
  {
    groups: [
      { enemyId: 'brute', count: 3, gap: 1.1 },
      { enemyId: 'swarm', count: 12, gap: 0.3 },
    ],
    delayAfter: 0,
  },
];
