import { enemies } from './enemies';
import type { UnitDef } from './unitTypes';

export type { UnitDef } from './unitTypes';

const storageKey = 'newtower.units.v1';

export function defaultUnits(): UnitDef[] {
  return enemies.map((enemy) => ({
    id: enemy.id,
    name: enemy.name,
    hp: enemy.hp,
    speed: enemy.speed,
    reward: enemy.reward,
    size: enemy.id === 'brute' ? 2 : 1,
    armor: enemy.id === 'brute' ? 4 : 0,
    magicArmor: enemy.id === 'swarm' ? 2 : 0,
    color: enemy.color,
  }));
}

export function loadUnits(): UnitDef[] {
  const saved = read();
  if (!saved) return defaultUnits();
  const units = saved.filter(isUnit);
  return units.length > 0 ? units : defaultUnits();
}

export function saveUnits(units: UnitDef[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(units));
  } catch {
    // Obrazek mógł przekroczyć limit zapisu.
  }
}

export function resetUnits(): UnitDef[] {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // j.w.
  }
  return defaultUnits();
}

function read(): UnitDef[] | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UnitDef[]) : null;
  } catch {
    return null;
  }
}

function isUnit(value: unknown): value is UnitDef {
  if (!value || typeof value !== 'object') return false;
  const unit = value as UnitDef;
  return typeof unit.id === 'string' && typeof unit.name === 'string' && typeof unit.hp === 'number';
}
