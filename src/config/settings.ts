import { gameConfig } from './gameConfig';
import { clamp } from '../core/math';

export interface Settings {
  music: number;
  sfx: number;
}

const defaults: Settings = {
  music: 0.7,
  sfx: 0.8,
};

export class SettingsStore {
  private data: Settings;

  constructor() {
    this.data = readSettings();
  }

  get(): Settings {
    return this.data;
  }

  update(patch: Partial<Settings>) {
    this.data = {
      music: clamp(patch.music ?? this.data.music, 0, 1),
      sfx: clamp(patch.sfx ?? this.data.sfx, 0, 1),
    };
    try {
      localStorage.setItem(gameConfig.storageKey, JSON.stringify(this.data));
    } catch {
      // Tryb prywatny potrafi zablokować zapis. Gra działa dalej na bieżących wartościach.
    }
  }
}

function readSettings(): Settings {
  try {
    const raw = localStorage.getItem(gameConfig.storageKey);
    if (!raw) return { ...defaults };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...defaults };
    const record = parsed as Partial<Settings>;
    return {
      music: clamp(typeof record.music === 'number' ? record.music : defaults.music, 0, 1),
      sfx: clamp(typeof record.sfx === 'number' ? record.sfx : defaults.sfx, 0, 1),
    };
  } catch {
    return { ...defaults };
  }
}
