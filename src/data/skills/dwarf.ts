import type { SkillNodeDef } from './types';

/** Odnoga krasnoludów: kuźnia i pancerz, wyrasta z czubka pnia. */
export const dwarfBranch: SkillNodeDef[] = [
  {
    id: 'dwarf-anvil',
    name: 'Kowadło',
    effect: 'Armaty mocniej biją w opancerzonych.',
    cost: 1,
    x: -1.85,
    y: -2.2,
    requires: ['sight'],
  },
  {
    id: 'dwarf-rune',
    name: 'Runa',
    effect: 'Mur rani wroga, który go dosięgnie.',
    cost: 1,
    x: -2.25,
    y: -2.75,
    requires: ['dwarf-anvil'],
  },
  {
    id: 'dwarf-heat',
    name: 'Żar',
    effect: 'Pociski zostawiają ogień na ścieżce.',
    cost: 1,
    x: 1.9,
    y: -2.15,
    requires: ['haste'],
  },
  {
    id: 'dwarf-plate',
    name: 'Płyta',
    effect: 'Wieże trudniej zniszczyć.',
    cost: 1,
    x: 2.45,
    y: -1.7,
    requires: ['dwarf-heat'],
  },
];
