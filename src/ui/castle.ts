import type { Graphics } from 'pixi.js';
import type { FactionId } from '../data/factions';

/** Zamek rysowany bramą w lewo. Obrót kontenera ustawia ją w stronę drogi. */
export function drawCastle(art: Graphics, faction: FactionId, pixel: number) {
  art.clear();
  const s = pixel;
  const wall = faction === 'elf' ? 0xd9d3c6 : faction === 'orc' ? 0x6b4b34 : 0x7d766c;
  const dark = faction === 'elf' ? 0x24563a : faction === 'orc' ? 0x3a2a1c : 0x5c564e;
  const accent = faction === 'elf' ? 0x8fbf8a : faction === 'orc' ? 0xc45a3a : 0xe0b45a;

  art.ellipse(s * 0.52, s * 0.9, s * 0.4, s * 0.06);
  art.fill({ color: 0x000000, alpha: 0.28 });

  art.roundRect(s * 0.2, s * 0.24, s * 0.62, s * 0.54, 2);
  art.fill(wall);

  const towers: Array<[number, number]> = [
    [0.1, 0.14],
    [0.66, 0.1],
    [0.1, 0.6],
    [0.66, 0.58],
  ];
  for (const [tx, ty] of towers) {
    art.rect(s * tx, s * ty, s * 0.24, s * 0.28);
    art.fill(dark);
    art.rect(s * tx, s * (ty - 0.045), s * 0.07, s * 0.06);
    art.fill(dark);
    art.rect(s * (tx + 0.16), s * (ty - 0.045), s * 0.07, s * 0.06);
    art.fill(dark);
  }

  if (faction === 'elf') {
    for (const [tx, ty] of towers) {
      art.poly([
        s * (tx - 0.02),
        s * ty,
        s * (tx + 0.12),
        s * (ty - 0.16),
        s * (tx + 0.26),
        s * ty,
      ]);
      art.fill(0x1e4a34);
    }
  }

  if (faction === 'orc') {
    for (let index = 0; index < 5; index += 1) {
      const x = 0.24 + index * 0.1;
      art.poly([s * x, s * 0.24, s * (x + 0.04), s * 0.08, s * (x + 0.08), s * 0.24]);
      art.fill(0x2a2118);
    }
  }

  art.roundRect(0, s * 0.38, s * 0.22, s * 0.28, 2);
  art.fill(0x241c16);
  art.rect(s * 0.07, s * 0.46, s * 0.07, s * 0.2);
  art.fill(accent);

  art.rect(s * 0.76, s * 0.02, s * 0.025, s * 0.18);
  art.fill(0xf4ecdc);
  art.poly([s * 0.785, s * 0.02, s * 0.96, s * 0.07, s * 0.785, s * 0.13]);
  art.fill(accent);
}
