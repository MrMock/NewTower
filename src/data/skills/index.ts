import type { FactionId } from '../factions';
import { loadSkills } from '../skillStore';
import { dwarfBranch } from './dwarf';
import { elfBranch } from './elf';
import { orcBranch } from './orc';
import type { SkillNodeDef } from './types';

export type { SkillNodeDef } from './types';
export { skillBase, skillPointPool } from './base';

/** Domyślne odnogi z plików. Edytor może je nadpisać w zapisie przeglądarki. */
export const skillBranches: Record<FactionId, SkillNodeDef[]> = {
  dwarf: dwarfBranch,
  elf: elfBranch,
  orc: orcBranch,
};

export interface ResolvedSkillNode extends SkillNodeDef {
  kind: 'base' | 'branch';
  pool: 'general' | 'faction';
}

export function skillTreeFor(faction: FactionId): ResolvedSkillNode[] {
  const library = loadSkills();
  return [
    ...library.base.map((node) => ({
      ...node,
      kind: 'base' as const,
      pool: node.pool ?? 'general',
    })),
    ...(library.branches[faction] ?? []).map((node) => ({
      ...node,
      kind: 'branch' as const,
      pool: node.pool ?? 'faction',
    })),
  ];
}

export function skillLibrary() {
  return loadSkills();
}
