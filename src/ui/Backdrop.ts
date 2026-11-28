import { Container, Graphics } from 'pixi.js';
import { theme } from '../config/theme';

/** Tło menu rysowane z kodu, bez plików graficznych. */
export class Backdrop extends Container {
  private readonly art = new Graphics();

  constructor() {
    super();
    this.addChild(this.art);
  }

  resize(width: number, height: number) {
    const art = this.art;
    art.clear();

    const bands = [0xc8ecfb, 0xa6ddf6, 0x8ec8ef, 0x79bce8];
    const bandH = height / bands.length;
    for (let index = 0; index < bands.length; index += 1) {
      art.rect(0, index * bandH, width, bandH + 1);
      art.fill(bands[index]);
    }

    const sun = Math.min(46, width * 0.035);
    art.circle(width * 0.82, height * 0.16, sun * 1.35);
    art.fill({ color: 0xfff3c4, alpha: 0.35 });
    art.circle(width * 0.82, height * 0.16, sun);
    art.fill(0xfff1b0);

    this.cloud(art, width * 0.16, height * 0.16, 1);
    this.cloud(art, width * 0.4, height * 0.1, 0.72);
    this.cloud(art, width * 0.58, height * 0.2, 0.5);

    art.ellipse(width * 0.2, height * 0.78, width * 0.55, height * 0.28);
    art.fill(0x8ed15f);
    art.ellipse(width * 0.72, height * 0.84, width * 0.5, height * 0.26);
    art.fill(0x6fbe4a);
    art.ellipse(width * 0.4, height * 0.96, width * 0.7, height * 0.22);
    art.fill(0x5aaa3c);

    if (width >= 900) {
      this.drawRoad(art, width, height);
      this.drawTower(art, width - 150, height * 0.8, Math.min(230, height * 0.36));
    }
  }

  private cloud(art: Graphics, x: number, y: number, scale: number) {
    art.ellipse(x, y, 34 * scale, 16 * scale);
    art.fill({ color: 0xffffff, alpha: 0.92 });
    art.ellipse(x + 22 * scale, y + 3 * scale, 26 * scale, 14 * scale);
    art.fill({ color: 0xffffff, alpha: 0.92 });
    art.ellipse(x - 22 * scale, y + 5 * scale, 22 * scale, 12 * scale);
    art.fill({ color: 0xffffff, alpha: 0.92 });
  }

  private drawRoad(art: Graphics, width: number, height: number) {
    const yLow = height * 0.74;
    const yHigh = height * 0.56;
    const trace = () => {
      art.moveTo(width * 0.04, yLow);
      art.lineTo(width * 0.16, yLow);
      art.lineTo(width * 0.16, yHigh);
      art.lineTo(width * 0.3, yHigh);
    };
    trace();
    art.stroke({ width: 22, color: theme.path, alpha: 0.95, cap: 'round', join: 'round' });
    trace();
    art.stroke({ width: 8, color: 0xfff0c8, alpha: 0.55, cap: 'round', join: 'round' });
  }

  private drawTower(art: Graphics, x: number, footY: number, size: number) {
    const span = size * 0.58;
    const left = x - span / 2;
    const baseTop = footY - size * 0.16;
    const shaftTop = footY - size * 0.74;
    const shaftLeft = left + span * 0.2;
    const shaftWidth = span * 0.6;

    art.ellipse(x, footY + 8, span * 0.55, 8);
    art.fill({ color: 0x3d6b28, alpha: 0.35 });

    art.poly([
      left - 10,
      footY,
      left + span + 10,
      footY,
      left + span - 6,
      baseTop,
      left + 6,
      baseTop,
    ]);
    art.fill(0xc4a882);

    art.rect(shaftLeft, shaftTop, shaftWidth, baseTop - shaftTop + size * 0.02);
    art.fill(0xe4d2b0);

    art.rect(shaftLeft, shaftTop, 5, baseTop - shaftTop);
    art.fill({ color: 0xfff6e4, alpha: 0.55 });

    art.rect(x - 4, shaftTop + size * 0.16, 8, size * 0.16);
    art.fill({ color: theme.gold, alpha: 0.9 });

    art.rect(x - span * 0.08, baseTop - size * 0.1, span * 0.16, size * 0.1);
    art.fill({ color: 0x141a17, alpha: 0.9 });

    const merlon = span * 0.16;
    const gap = 5;
    const crownY = shaftTop - 14;
    for (let index = 0; index < 3; index += 1) {
      art.rect(shaftLeft + 4 + index * (merlon + gap), crownY, merlon, 14);
      art.fill(0xd7c4a2);
    }

    art.moveTo(x, crownY);
    art.lineTo(x, crownY - size * 0.16);
    art.stroke({ width: 2, color: theme.parchment, alpha: 0.75 });

    const flagTop = crownY - size * 0.16;
    art.poly([x, flagTop, x + 18, flagTop + 7, x, flagTop + 14]);
    art.fill({ color: theme.base, alpha: 0.95 });
  }
}
