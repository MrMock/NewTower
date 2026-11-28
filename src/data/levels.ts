import { level1 } from './level1';
import type { LevelDef } from './types';

export const levels: LevelDef[] = [level1];

export function getLevel(id: string): LevelDef {
  const level = levels.find((item) => item.id === id);
  if (!level) {
    throw new Error(`Nieznany poziom: ${id}`);
  }
  return level;
}
