import type { FactionId } from './factions';
import { factions } from './factions';
import { skillBase } from './skills/base';
import { skillPointPool } from './skills/base';
import { dwarfBranch } from './skills/dwarf';
import { elfBranch } from './skills/elf';
import { orcBranch } from './skills/orc';
import type { SkillNodeDef } from './skills/types';

const storageKey = 'newtower.skills.v1';

export interface SkillLibrary {
  base: SkillNodeDef[];
  branches: Record<FactionId, SkillNodeDef[]>;
  generalPool: number;
  factionPools: Record<FactionId, number>;
}

export function loadSkills(): SkillLibrary {
  const defaults = defaultLibrary();
  const saved = read();
  if (!saved) return defaults;
  const base = sanitize(saved.base, defaults.base);
  if (!base.some((node) => node.id === 'core')) return defaults;
  return {
    base,
    branches: {
      dwarf: sanitize(saved.branches?.dwarf, defaults.branches.dwarf),
      elf: sanitize(saved.branches?.elf, defaults.branches.elf),
      orc: sanitize(saved.branches?.orc, defaults.branches.orc),
    },
    generalPool: numberOr(saved.generalPool, defaults.generalPool),
    factionPools: {
      dwarf: numberOr(saved.factionPools?.dwarf, defaults.factionPools.dwarf),
      elf: numberOr(saved.factionPools?.elf, defaults.factionPools.elf),
      orc: numberOr(saved.factionPools?.orc, defaults.factionPools.orc),
    },
  };
}

export function saveSkills(library: SkillLibrary) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(library));
  } catch {
    // Zapis bywa zablokowany.
  }
}

export function resetSkills(): SkillLibrary {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // j.w.
  }
  return defaultLibrary();
}

export function defaultLibrary(): SkillLibrary {
  const factionPools = {} as Record<FactionId, number>;
  for (const faction of factions) factionPools[faction.id] = 3;
  return {
    base: skillBase.map(copyNode),
    branches: {
      dwarf: dwarfBranch.map(copyNode),
      elf: elfBranch.map(copyNode),
      orc: orcBranch.map(copyNode),
    },
    generalPool: skillPointPool,
    factionPools,
  };
}

function copyNode(node: SkillNodeDef): SkillNodeDef {
  return {
    ...node,
    requires: [...node.requires],
  };
}

function sanitize(value: unknown, fallback: SkillNodeDef[]): SkillNodeDef[] {
  if (!Array.isArray(value)) return fallback.map(copyNode);
  const nodes = value.filter(isNode).map(copyNode);
  return nodes.length > 0 ? nodes : fallback.map(copyNode);
}

function isNode(value: unknown): value is SkillNodeDef {
  if (!value || typeof value !== 'object') return false;
  const node = value as SkillNodeDef;
  return typeof node.id === 'string' && typeof node.name === 'string' && typeof node.x === 'number' && typeof node.y === 'number' && Array.isArray(node.requires);
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function read(): SkillLibrary | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as SkillLibrary;
  } catch {
    return null;
  }
}
