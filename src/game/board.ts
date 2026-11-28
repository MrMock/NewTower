import type { Cell, LevelDef } from '../data/types';

/** Małe pole. Cztery takie obok siebie to szerokość drogi. */
export const PATH_WIDTH = 4;
/** Piksele jednego małego pola. Ma być drobno, mapa jest większa niż ekran. */
export const CELL_PX = 16;
/** Zapas trawy wokół planszy, w grubych polach. */
export const BOARD_MARGIN = 8;
/** Zamek na końcu drogi, w małych polach. */
export const CASTLE_SIZE = 10;

export type Facing = 'left' | 'right' | 'up' | 'down';

export interface CastleFootprint {
  c: number;
  r: number;
  size: number;
  facing: Facing;
}

export interface Board {
  cols: number;
  rows: number;
  path: Set<string>;
  castleCells: Set<string>;
  treeCells: Set<string>;
  propCells: Set<string>;
  start: Cell;
  /** Środki kolejnych odcinków drogi, w małych polach. */
  route: Cell[];
  castle: CastleFootprint;
}

/**
 * Z grubej trasy poziomu robi drobną siatkę.
 * Jedna stara kratka staje się kwadratem 4×4. Droga ma więc 4 małe pola szerokości:
 * 4 małe jednostki obok siebie albo 2 jednostki po 2×2.
 * Wokół jest zapas trawy, żeby mapę dało się przesuwać i zabudować.
 */
export function buildBoard(level: LevelDef): Board {
  const margin = BOARD_MARGIN;
  const cols = (level.cols + margin * 2) * PATH_WIDTH;
  const rows = (level.rows + margin * 2) * PATH_WIDTH;
  const path = new Set<string>();

  for (const cell of level.path) {
    fillBlock(path, cell, margin, cols, rows);
  }

  const treeCells = new Set<string>();
  for (const tree of level.trees ?? []) {
    if (level.path.some((cell) => cell.c === tree.c && cell.r === tree.r)) continue;
    fillBlock(treeCells, tree, margin, cols, rows);
  }

  const propCells = new Set<string>();
  for (const prop of level.props ?? []) {
    fillBlock(propCells, prop, margin, cols, rows);
  }

  const last = level.path[level.path.length - 1];
  const previous = level.path[level.path.length - 2] ?? last;
  const stepC = Math.sign(last.c - previous.c);
  const stepR = Math.sign(last.r - previous.r);
  const anchor = level.castle ?? last;
  const endC = (anchor.c + margin) * PATH_WIDTH;
  const endR = (anchor.r + margin) * PATH_WIDTH;
  let dirC = Math.sign(last.c - anchor.c);
  let dirR = Math.sign(last.r - anchor.r);
  if (dirC === 0 && dirR === 0) {
    dirC = -stepC;
    dirR = -stepR;
  }
  if (dirC === 0 && dirR === 0) dirC = -1;
  const facing: Facing = dirC < 0 ? 'left' : dirC > 0 ? 'right' : dirR < 0 ? 'up' : 'down';

  let castleC = endC;
  let castleR = endR - Math.floor((CASTLE_SIZE - PATH_WIDTH) / 2);
  if (dirC < 0) castleC = endC;
  if (dirC > 0) castleC = endC + PATH_WIDTH - CASTLE_SIZE;
  if (dirR !== 0) {
    castleC = endC - Math.floor((CASTLE_SIZE - PATH_WIDTH) / 2);
    castleR = dirR < 0 ? endR : endR + PATH_WIDTH - CASTLE_SIZE;
  }

  const castleCells = new Set<string>();
  for (let row = 0; row < CASTLE_SIZE; row += 1) {
    for (let column = 0; column < CASTLE_SIZE; column += 1) {
      const nextC = castleC + column;
      const nextR = castleR + row;
      if (nextC >= 0 && nextR >= 0 && nextC < cols && nextR < rows) {
        castleCells.add(`${nextC},${nextR}`);
      }
    }
  }

  const first = level.path[0];
  return {
    cols,
    rows,
    path,
    castleCells,
    treeCells,
    propCells,
    start: {
      c: (first.c + margin) * PATH_WIDTH + PATH_WIDTH / 2,
      r: (first.r + margin) * PATH_WIDTH + PATH_WIDTH / 2,
    },
    route: level.path.map((cell) => ({
      c: (cell.c + margin) * PATH_WIDTH + PATH_WIDTH / 2,
      r: (cell.r + margin) * PATH_WIDTH + PATH_WIDTH / 2,
    })),
    castle: { c: castleC, r: castleR, size: CASTLE_SIZE, facing },
  };
}

function fillBlock(target: Set<string>, cell: Cell, margin: number, cols: number, rows: number) {
  const originC = (cell.c + margin) * PATH_WIDTH;
  const originR = (cell.r + margin) * PATH_WIDTH;
  for (let row = 0; row < PATH_WIDTH; row += 1) {
    for (let column = 0; column < PATH_WIDTH; column += 1) {
      const nextC = originC + column;
      const nextR = originR + row;
      if (nextC >= 0 && nextR >= 0 && nextC < cols && nextR < rows) {
        target.add(`${nextC},${nextR}`);
      }
    }
  }
}

/** Grube pole planszy pod pikselem mapy. */
export function coarseCell(localX: number, localY: number, cols: number, rows: number): Cell | null {
  const column = Math.floor(localX / CELL_PX / PATH_WIDTH) - BOARD_MARGIN;
  const row = Math.floor(localY / CELL_PX / PATH_WIDTH) - BOARD_MARGIN;
  if (column < 0 || row < 0 || column >= cols || row >= rows) return null;
  return { c: column, r: row };
}

export function cellKey(column: number, row: number): string {
  return `${column},${row}`;
}

/** Lewy górny róg zabudowy tak, żeby kursor był blisko jej środka. */
export function footprintOrigin(cell: Cell, size: number): Cell {
  return {
    c: cell.c - Math.floor(size / 2),
    r: cell.r - Math.floor(size / 2),
  };
}

export function footprintCells(origin: Cell, size: number): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      cells.push({ c: origin.c + column, r: origin.r + row });
    }
  }
  return cells;
}

export function rectsOverlap(
  a: Cell,
  aSize: number,
  b: Cell,
  bSize: number,
): boolean {
  return a.c < b.c + bSize && a.c + aSize > b.c && a.r < b.r + bSize && a.r + aSize > b.r;
}
