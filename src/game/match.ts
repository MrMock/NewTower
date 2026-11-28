import { loadUnits } from '../data/unitStore';
import { getBuilding, type BuildingDef } from '../data/buildings';
import type { LevelDef } from '../data/types';
import { footprintCells, rectsOverlap } from './board';

export interface PlacedBuilding {
  uid: number;
  buildingId: string;
  c: number;
  r: number;
}

/** Surowce i postawione budynki jednej planszy. */
export class Match {
  gold: number;
  stone: number;
  lives: number;
  /** Indeks następnej fali do rozliczenia. */
  waveIndex: number;
  readonly placed: PlacedBuilding[] = [];
  private nextUid = 1;

  constructor(level: LevelDef) {
    this.gold = level.startGold;
    this.stone = 0;
    this.lives = level.lives;
    this.waveIndex = 0;
  }

  foodUsed(): number {
    return this.placed.reduce((sum, placed) => sum + this.def(placed).food, 0);
  }

  foodCap(): number {
    return this.placed.reduce((sum, placed) => sum + this.def(placed).foodCap, 0);
  }

  /** Dlaczego tego budynku nie da się postawić. Pusty napis oznacza, że wolno. */
  blockReason(def: BuildingDef): string {
    if (this.gold < def.gold) return 'Za mało złota';
    if (this.stone < def.stone) return 'Za mało kamienia';
    if (this.foodUsed() + def.food > this.foodCap() + def.foodCap) {
      return 'Za mało jedzenia — farma w zakładce Ekonomia podnosi limit';
    }
    return '';
  }

  place(
    def: BuildingDef,
    originC: number,
    originR: number,
    blocked: Set<string>,
    cols: number,
    rows: number,
  ): string {
    for (const cell of footprintCells({ c: originC, r: originR }, def.size)) {
      if (cell.c < 0 || cell.r < 0 || cell.c >= cols || cell.r >= rows) return 'Poza mapą';
      if (blocked.has(`${cell.c},${cell.r}`)) return 'Tu jest droga albo zamek';
    }
    if (this.overlaps(originC, originR, def.size)) return 'Tu już coś stoi';
    const reason = this.blockReason(def);
    if (reason) return reason;
    this.gold -= def.gold;
    this.stone -= def.stone;
    this.placed.push({ uid: this.nextUid, buildingId: def.id, c: originC, r: originR });
    this.nextUid += 1;
    return '';
  }

  remove(uid: number) {
    const index = this.placed.findIndex((placed) => placed.uid === uid);
    if (index < 0) return;
    const def = this.def(this.placed[index]);
    this.gold += Math.floor(def.gold / 2);
    this.stone += Math.floor(def.stone / 2);
    this.placed.splice(index, 1);
  }

  /** Złoto z fali (nagrody wrogów) plus dochód budynków. Kamień z kamieniołomów. */
  collectWave(level: LevelDef): string {
    let gold = 0;
    let stone = 0;
    for (const placed of this.placed) {
      const def = this.def(placed);
      gold += def.goldPerWave;
      stone += def.stonePerWave;
    }
    const wave = level.waves[this.waveIndex];
    const waveNumber = this.waveIndex + 1;
    if (wave) {
      for (const group of wave.groups) {
        const enemy = loadUnits().find((item) => item.id === group.enemyId);
        gold += group.count * (enemy?.reward ?? 0);
      }
      this.waveIndex += 1;
    }
    this.gold += gold;
    this.stone += stone;
    if (!wave) {
      return `Dochód budynków: +${gold} złota, +${stone} kamienia`;
    }
    return `Fala ${waveNumber}: +${gold} złota, +${stone} kamienia`;
  }

  fits(column: number, row: number, size: number): boolean {
    return !this.overlaps(column, row, size);
  }

  private overlaps(column: number, row: number, size: number): boolean {
    return this.placed.some((placed) => {
      const other = getBuilding(placed.buildingId);
      return other ? rectsOverlap({ c: column, r: row }, size, placed, other.size) : false;
    });
  }

  private def(placed: PlacedBuilding): BuildingDef {
    const found = getBuilding(placed.buildingId);
    if (!found) throw new Error(`Nieznany budynek: ${placed.buildingId}`);
    return found;
  }
}
