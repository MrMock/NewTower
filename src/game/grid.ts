import type { Cell, LevelDef } from '../data/types';

export interface MapLayout {
  tile: number;
  originX: number;
  originY: number;
  mapW: number;
  mapH: number;
  railX: number;
  railY: number;
  railW: number;
  railH: number;
}

const footHeight = 52;

export function layoutMap(
  viewW: number,
  viewH: number,
  cols: number,
  rows: number,
  top = 118,
): MapLayout {
  const outer = 16;
  const railGap = 16;
  const railW = viewW >= 1280 ? 292 : viewW >= 900 ? 250 : 214;
  const mapAreaW = Math.max(cols * 8, viewW - outer * 2 - railGap - railW);
  const mapAreaH = Math.max(rows * 8, viewH - top - footHeight);
  const tile = Math.max(8, Math.floor(Math.min(mapAreaW / cols, mapAreaH / rows)));
  const mapW = tile * cols;
  const mapH = tile * rows;
  const originX = Math.floor(outer + Math.max(0, (mapAreaW - mapW) / 2));
  const originY = Math.floor(top + Math.max(0, (mapAreaH - mapH) / 2));
  return {
    tile,
    originX,
    originY,
    mapW,
    mapH,
    railX: viewW - outer - railW,
    railY: top,
    railW,
    railH: Math.max(120, viewH - top - 12),
  };
}

export function cellCenter(cell: Cell, layout: MapLayout): { x: number; y: number } {
  return {
    x: layout.originX + cell.c * layout.tile + layout.tile / 2,
    y: layout.originY + cell.r * layout.tile + layout.tile / 2,
  };
}

export function pathKey(cell: Cell): string {
  return `${cell.c},${cell.r}`;
}

export function pathSet(level: LevelDef): Set<string> {
  return new Set(level.path.map(pathKey));
}
