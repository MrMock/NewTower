import { getLevel } from './levels';
import type { Cell, LevelDef, WaveDef } from './types';

const storageKey = 'newtower.levels.v1';

export function loadLevel(id: string): LevelDef {
  const saved = readAll()[id];
  if (saved && sameShape(saved)) return prepare(saved);
  return prepare(getLevel(id));
}

export function saveLevel(level: LevelDef) {
  const all = readAll();
  all[level.id] = prepare(level);
  try {
    localStorage.setItem(storageKey, JSON.stringify(all));
  } catch {
    // Zapis w przeglądarce bywa zablokowany. Edycja i tak zostaje do odświeżenia karty.
  }
}

export function resetLevel(id: string): LevelDef {
  const all = readAll();
  delete all[id];
  try {
    localStorage.setItem(storageKey, JSON.stringify(all));
  } catch {
    // j.w.
  }
  return prepare(getLevel(id));
}

export function prepare(level: LevelDef): LevelDef {
  const path = level.path.map(copyCell);
  const end = path[path.length - 1];
  return {
    id: level.id,
    name: level.name,
    cols: level.cols,
    rows: level.rows,
    path,
    trees: (level.trees ?? []).map(copyCell).filter((tree) => !path.some((cell) => sameCell(cell, tree))),
    castle: level.castle ? copyCell(level.castle) : end ? copyCell(end) : undefined,
    props: (level.props ?? []).map((prop) => ({ propId: prop.propId, c: prop.c, r: prop.r })),
    waves: level.waves.map(copyWave),
    startGold: level.startGold,
    lives: level.lives,
  };
}

function copyCell(cell: Cell): Cell {
  return { c: cell.c, r: cell.r };
}

function copyWave(wave: WaveDef): WaveDef {
  return {
    delayAfter: wave.delayAfter,
    groups: wave.groups.map((group) => ({
      enemyId: group.enemyId,
      count: group.count,
      gap: group.gap,
    })),
  };
}

function sameCell(a: Cell, b: Cell): boolean {
  return a.c === b.c && a.r === b.r;
}

function readAll(): Record<string, LevelDef> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, LevelDef>;
  } catch {
    return {};
  }
}

function sameShape(value: LevelDef): boolean {
  return Boolean(
    value &&
      typeof value.id === 'string' &&
      Array.isArray(value.path) &&
      value.path.length >= 2 &&
      Array.isArray(value.waves),
  );
}
