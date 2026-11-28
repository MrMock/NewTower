import type { Graphics } from 'pixi.js';
import type { FactionId } from '../data/factions';

/** Herb frakcji złożony z prostych figur. `size` to bok kwadratu, w którym się mieści. */
export function drawEmblem(art: Graphics, id: FactionId, cx: number, cy: number, size: number) {
  art.clear();
  const s = size;

  if (id === 'dwarf') {
    drawDwarf(art, cx, cy, s);
    return;
  }
  if (id === 'elf') {
    drawElf(art, cx, cy, s);
    return;
  }
  drawOrc(art, cx, cy, s);
}

function drawDwarf(art: Graphics, cx: number, cy: number, s: number) {
  art.poly([cx - s * 0.62, cy + s * 0.28, cx - s * 0.22, cy - s * 0.28, cx + s * 0.08, cy + s * 0.28]);
  art.fill({ color: 0x4a463e, alpha: 0.95 });
  art.poly([cx - s * 0.08, cy + s * 0.28, cx + s * 0.28, cy - s * 0.48, cx + s * 0.62, cy + s * 0.28]);
  art.fill(0x5c574c);
  art.poly([cx + s * 0.16, cy - s * 0.22, cx + s * 0.28, cy - s * 0.48, cx + s * 0.4, cy - s * 0.22]);
  art.fill(0xf4ecdc);

  art.ellipse(cx - s * 0.02, cy + s * 0.34, s * 0.28, s * 0.06);
  art.fill({ color: 0x000000, alpha: 0.28 });

  art.roundRect(cx - s * 0.26, cy + s * 0.02, s * 0.48, s * 0.32, 3);
  art.fill(0x8d6a3a);
  art.rect(cx - s * 0.26, cy + s * 0.16, s * 0.48, s * 0.045);
  art.fill(0x2a2118);

  art.circle(cx - s * 0.02, cy - s * 0.08, s * 0.13);
  art.fill(0xd7b08a);
  art.poly([
    cx - s * 0.12,
    cy - s * 0.02,
    cx + s * 0.08,
    cy - s * 0.02,
    cx - s * 0.02,
    cy + s * 0.18,
  ]);
  art.fill(0xc4a574);
  art.poly([cx - s * 0.14, cy - s * 0.12, cx - s * 0.02, cy - s * 0.32, cx + s * 0.1, cy - s * 0.12]);
  art.fill(0x8a8478);

  art.rect(cx + s * 0.22, cy - s * 0.12, s * 0.035, s * 0.4);
  art.fill(0x3a2a1c);
  art.rect(cx + s * 0.12, cy - s * 0.18, s * 0.22, s * 0.1);
  art.fill(0xb7b1a6);
}

function drawElf(art: Graphics, cx: number, cy: number, s: number) {
  art.poly([cx - s * 0.55, cy + s * 0.34, cx - s * 0.36, cy - s * 0.08, cx - s * 0.16, cy + s * 0.34]);
  art.fill(0x1b4430);
  art.poly([cx + s * 0.18, cy + s * 0.34, cx + s * 0.4, cy - s * 0.28, cx + s * 0.6, cy + s * 0.34]);
  art.fill(0x24563a);
  art.rect(cx + s * 0.37, cy + s * 0.18, s * 0.04, s * 0.16);
  art.fill(0x5c4030);

  art.ellipse(cx, cy + s * 0.36, s * 0.16, s * 0.04);
  art.fill({ color: 0x000000, alpha: 0.25 });

  art.roundRect(cx - s * 0.07, cy - s * 0.08, s * 0.14, s * 0.42, 6);
  art.fill(0x2f6b45);
  art.circle(cx, cy - s * 0.2, s * 0.09);
  art.fill(0xe6d2b8);

  art.poly([cx - s * 0.03, cy - s * 0.26, cx - s * 0.14, cy - s * 0.36, cx, cy - s * 0.2]);
  art.fill(0xe6d2b8);
  art.poly([cx + s * 0.03, cy - s * 0.26, cx + s * 0.14, cy - s * 0.36, cx, cy - s * 0.2]);
  art.fill(0xe6d2b8);

  art.moveTo(cx + s * 0.16, cy - s * 0.16);
  art.lineTo(cx + s * 0.34, cy + s * 0.04);
  art.lineTo(cx + s * 0.16, cy + s * 0.24);
  art.stroke({ width: Math.max(2, s * 0.03), color: 0xc6a36a, cap: 'round', join: 'round' });
  art.moveTo(cx + s * 0.16, cy - s * 0.16);
  art.lineTo(cx + s * 0.16, cy + s * 0.24);
  art.stroke({ width: 1, color: 0xf4ecdc, alpha: 0.75 });
}

function drawOrc(art: Graphics, cx: number, cy: number, s: number) {
  art.rect(cx - s * 0.48, cy - s * 0.36, s * 0.035, s * 0.62);
  art.fill(0x3a2a1c);
  art.poly([cx - s * 0.45, cy - s * 0.36, cx - s * 0.16, cy - s * 0.24, cx - s * 0.45, cy - s * 0.1]);
  art.fill(0x8d4d3e);

  art.ellipse(cx, cy + s * 0.36, s * 0.28, s * 0.05);
  art.fill({ color: 0x000000, alpha: 0.28 });

  art.roundRect(cx - s * 0.28, cy - s * 0.02, s * 0.56, s * 0.38, 3);
  art.fill(0x5a682e);
  art.rect(cx - s * 0.28, cy + s * 0.12, s * 0.56, s * 0.05);
  art.fill(0x2a2118);

  art.circle(cx, cy - s * 0.16, s * 0.15);
  art.fill(0x6d8438);
  art.rect(cx - s * 0.12, cy - s * 0.24, s * 0.24, s * 0.045);
  art.fill(0x3d4a22);

  art.poly([cx - s * 0.05, cy - s * 0.04, cx - s * 0.01, cy - s * 0.04, cx - s * 0.07, cy + s * 0.08]);
  art.fill(0xf4ecdc);
  art.poly([cx + s * 0.01, cy - s * 0.04, cx + s * 0.05, cy - s * 0.04, cx + s * 0.07, cy + s * 0.08]);
  art.fill(0xf4ecdc);

  art.rect(cx + s * 0.3, cy - s * 0.28, s * 0.035, s * 0.58);
  art.fill(0x3a2a1c);
  art.poly([cx + s * 0.33, cy - s * 0.26, cx + s * 0.54, cy - s * 0.12, cx + s * 0.33, cy + s * 0.02]);
  art.fill(0xb7b1a6);
}
