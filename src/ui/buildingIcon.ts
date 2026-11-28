import type { Graphics } from 'pixi.js';
import type { BuildingDef } from '../data/buildings';

/** Mały znaczek budynku, środek w (0, 0). */
export function drawBuildingIcon(art: Graphics, def: BuildingDef, size: number) {
  art.clear();
  const s = size;
  if (def.tab === 'attack') {
    art.circle(0, 0, s * 0.34);
    art.fill(def.color);
    art.rect(s * 0.02, -s * 0.06, s * 0.32, s * 0.1);
    art.fill(0xf4ecdc);
    return;
  }
  if (def.tab === 'defense') {
    art.poly([-s * 0.3, s * 0.2, 0, -s * 0.34, s * 0.3, s * 0.2]);
    art.fill(def.color);
    art.rect(-s * 0.05, -s * 0.02, s * 0.1, s * 0.22);
    art.fill(0xf4ecdc);
    return;
  }
  art.roundRect(-s * 0.28, -s * 0.16, s * 0.56, s * 0.38, 3);
  art.fill(def.color);
  art.rect(-s * 0.08, -s * 0.34, s * 0.16, s * 0.2);
  art.fill(0xf4ecdc);
}
