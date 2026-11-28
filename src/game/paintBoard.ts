import type { Graphics } from 'pixi.js';
import { theme } from '../config/theme';
import type { LevelDef } from '../data/types';
import { BOARD_MARGIN, CELL_PX, PATH_WIDTH, type Board } from './board';

/** Trawa, droga, siatka i drzewa. Zamek rysuje osobny widok. */
export function paintBoard(art: Graphics, board: Board, level: LevelDef) {
  const width = board.cols * CELL_PX;
  const height = board.rows * CELL_PX;
  art.clear();
  art.rect(0, 0, width, height);
  art.fill(theme.grassA);

  for (let row = 0; row < board.rows; row += PATH_WIDTH) {
    for (let column = 0; column < board.cols; column += PATH_WIDTH) {
      if (((column + row) / PATH_WIDTH) % 2 !== 0) continue;
      art.rect(column * CELL_PX, row * CELL_PX, PATH_WIDTH * CELL_PX, PATH_WIDTH * CELL_PX);
      art.fill(theme.grassB);
    }
  }

  for (const key of board.path) {
    const [column, row] = key.split(',').map(Number);
    art.rect(column * CELL_PX, row * CELL_PX, CELL_PX, CELL_PX);
    art.fill(theme.path);
  }

  for (let column = 0; column <= board.cols; column += 1) {
    art.moveTo(column * CELL_PX, 0);
    art.lineTo(column * CELL_PX, height);
  }
  for (let row = 0; row <= board.rows; row += 1) {
    art.moveTo(0, row * CELL_PX);
    art.lineTo(width, row * CELL_PX);
  }
  art.stroke({ width: 1, color: 0x3f7a2c, alpha: 0.22 });

  for (let column = 0; column <= board.cols; column += PATH_WIDTH) {
    art.moveTo(column * CELL_PX, 0);
    art.lineTo(column * CELL_PX, height);
  }
  for (let row = 0; row <= board.rows; row += PATH_WIDTH) {
    art.moveTo(0, row * CELL_PX);
    art.lineTo(width, row * CELL_PX);
  }
  art.stroke({ width: 1, color: 0x2f5e22, alpha: 0.28 });

  const route = board.route;
  if (route.length > 0) {
    art.moveTo(route[0].c * CELL_PX, route[0].r * CELL_PX);
    for (let index = 1; index < route.length; index += 1) {
      art.lineTo(route[index].c * CELL_PX, route[index].r * CELL_PX);
    }
    art.stroke({
      width: Math.max(4, CELL_PX * 1.1),
      color: theme.pathLine,
      alpha: 0.55,
      cap: 'round',
      join: 'round',
    });
    art.circle(route[0].c * CELL_PX, route[0].r * CELL_PX, CELL_PX * 0.7);
    art.fill(theme.spawn);
  }

  for (const tree of level.trees ?? []) {
    const x = ((tree.c + BOARD_MARGIN) * PATH_WIDTH + PATH_WIDTH / 2) * CELL_PX;
    const y = ((tree.r + BOARD_MARGIN) * PATH_WIDTH + PATH_WIDTH / 2) * CELL_PX;
    paintTree(art, x, y);
  }

  art.rect(0, 0, width, height);
  art.stroke({ width: 3, color: theme.hud, alpha: 0.85 });
}

function paintTree(art: Graphics, x: number, y: number) {
  art.rect(x - 3, y - 2, 6, 12);
  art.fill(0x8d5a32);
  art.poly([x - 14, y - 2, x, y - 28, x + 14, y - 2]);
  art.fill(0x2f8a3c);
  art.poly([x - 10, y - 12, x, y - 34, x + 10, y - 12]);
  art.fill(0x46a84e);
}
