import type { SkillNodeDef } from './types';

/** Odnoga elfów: łuk i las. Krótka gałąź u góry i ostroga przy sidłach. */
export const elfBranch: SkillNodeDef[] = [
  {
    id: 'elf-wind',
    name: 'Wiatr',
    effect: 'Strzały dolatują dalej.',
    cost: 1,
    x: -1.75,
    y: -2.15,
    requires: ['sight'],
  },
  {
    id: 'elf-poison',
    name: 'Jad',
    effect: 'Trafienie zostawia truciznę.',
    cost: 1,
    x: 1.85,
    y: -2.2,
    requires: ['haste'],
  },
  {
    id: 'elf-thorn',
    name: 'Cierń',
    effect: 'Trucizna dodatkowo spowalnia.',
    cost: 1,
    x: 2.4,
    y: -1.75,
    requires: ['elf-poison'],
  },
  {
    id: 'elf-root',
    name: 'Korzeń',
    effect: 'Sidła zatrzymują wroga na chwilę.',
    cost: 1,
    x: 1.45,
    y: 1.7,
    requires: ['trap'],
  },
  {
    id: 'elf-grove',
    name: 'Gaj',
    effect: 'Spowolnienie trwa dłużej.',
    cost: 1,
    x: 2.05,
    y: 2.15,
    requires: ['elf-root'],
  },
];
