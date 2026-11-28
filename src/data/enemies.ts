import type { EnemyDef } from './types';

export const enemies: EnemyDef[] = [
  {
    id: 'runner',
    name: 'Biegacz',
    hp: 30,
    speed: 1.6,
    reward: 6,
    color: 0x8e9a55,
  },
  {
    id: 'swarm',
    name: 'Rój',
    hp: 12,
    speed: 2.3,
    reward: 4,
    color: 0xc4b15a,
  },
  {
    id: 'brute',
    name: 'Taran',
    hp: 140,
    speed: 0.65,
    reward: 16,
    color: 0x8d4d3e,
  },
];
