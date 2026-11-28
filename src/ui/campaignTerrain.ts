import type { Graphics } from 'pixi.js';
import { theme } from '../config/theme';

export interface MapArea {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Szkic krainy: góry, las, rzeka i wzgórza. Bez plików graficznych. */
export function drawCampaignTerrain(art: Graphics, area: MapArea, accent: number) {
  const { x, y, w, h } = area;
  art.clear();

  art.roundRect(x, y, w, h, 10);
  art.fill(0x8ed15f);
  art.roundRect(x + 10, y + 10, w - 20, h - 20, 8);
  art.fill(0x74c44e);

  const river: Array<[number, number]> = [
    [0.94, 0.06],
    [0.8, 0.22],
    [0.7, 0.38],
    [0.58, 0.5],
    [0.5, 0.64],
    [0.62, 0.82],
    [0.46, 0.98],
  ];
  art.moveTo(x + river[0][0] * w, y + river[0][1] * h);
  for (let index = 1; index < river.length; index += 1) {
    art.lineTo(x + river[index][0] * w, y + river[index][1] * h);
  }
  art.stroke({
    width: Math.max(10, w * 0.02),
    color: 0x4aa4d8,
    alpha: 0.9,
    cap: 'round',
    join: 'round',
  });

  art.ellipse(x + w * 0.78, y + h * 0.2, w * 0.045, h * 0.035);
  art.fill({ color: 0x7ec8ef, alpha: 0.95 });

  drawPeak(art, x + w * 0.1, y + h * 0.3, w * 0.11, h * 0.18, 0x8d97a3);
  drawPeak(art, x + w * 0.18, y + h * 0.22, w * 0.13, h * 0.22, 0x9aa6b2);
  drawPeak(art, x + w * 0.06, y + h * 0.2, w * 0.08, h * 0.14, 0x7e8894);
  art.poly([
    x + w * 0.14,
    y + h * 0.16,
    x + w * 0.18,
    y + h * 0.08,
    x + w * 0.23,
    y + h * 0.16,
  ]);
  art.fill({ color: 0xf4ecdc, alpha: 0.85 });

  const trees: Array<[number, number]> = [
    [0.3, 0.4],
    [0.38, 0.46],
    [0.28, 0.52],
    [0.42, 0.38],
    [0.36, 0.58],
    [0.46, 0.5],
  ];
  for (const [tx, ty] of trees) {
    drawTree(art, x + tx * w, y + ty * h, Math.min(w, h) * 0.045);
  }

  art.ellipse(x + w * 0.28, y + h * 0.86, w * 0.14, h * 0.045);
  art.fill({ color: 0x5aaa3c, alpha: 0.95 });
  art.ellipse(x + w * 0.48, y + h * 0.9, w * 0.16, h * 0.04);
  art.fill({ color: 0x4e9a34, alpha: 0.9 });

  art.moveTo(x + w * 0.8, y + h * 0.62);
  art.lineTo(x + w * 0.9, y + h * 0.5);
  art.lineTo(x + w * 0.86, y + h * 0.72);
  art.stroke({ width: 2, color: 0x6a4030, alpha: 0.8, join: 'round' });

  art.roundRect(x, y, w, h, 10);
  art.stroke({ width: 2, color: accent, alpha: 0.75 });

  const compassX = x + 26;
  const compassY = y + 26;
  art.moveTo(compassX, compassY - 11);
  art.lineTo(compassX, compassY + 11);
  art.moveTo(compassX - 8, compassY);
  art.lineTo(compassX + 8, compassY);
  art.stroke({ width: 1.5, color: theme.gold, alpha: 0.8 });
}

export function drawRoad(art: Graphics, points: Array<{ x: number; y: number }>) {
  art.clear();
  if (points.length < 2) return;
  art.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    art.lineTo(points[index].x, points[index].y);
  }
  art.stroke({
    width: 10,
    color: 0xc4894a,
    alpha: 0.9,
    cap: 'round',
    join: 'round',
  });
  art.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    art.lineTo(points[index].x, points[index].y);
  }
  art.stroke({
    width: 3,
    color: 0xfff0c8,
    alpha: 0.35,
    cap: 'round',
    join: 'round',
  });
}

function drawPeak(art: Graphics, x: number, y: number, w: number, h: number, color: number) {
  art.poly([x, y + h * 0.5, x + w * 0.5, y - h * 0.5, x + w, y + h * 0.5]);
  art.fill(color);
}

function drawTree(art: Graphics, x: number, y: number, s: number) {
  art.rect(x - s * 0.08, y, s * 0.16, s * 0.45);
  art.fill(0x8d5a32);
  art.poly([x - s * 0.45, y + s * 0.05, x, y - s * 0.7, x + s * 0.45, y + s * 0.05]);
  art.fill(0x2f8a3c);
  art.poly([x - s * 0.32, y - s * 0.15, x, y - s * 0.85, x + s * 0.32, y - s * 0.15]);
  art.fill(0x46a84e);
}
