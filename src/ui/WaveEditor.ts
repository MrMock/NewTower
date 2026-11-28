import { Container, Graphics, Text } from 'pixi.js';
import { loadUnits } from '../data/unitStore';
import type { WaveDef } from '../data/types';
import { font, theme } from '../config/theme';
import { MenuButton } from './MenuButton';

/** Prawa kolumna edytora: liczba fal i skład zaznaczonej fali. */
export class WaveEditor extends Container {
  private waves: WaveDef[] = [];
  private selected = 0;
  private readonly background = new Graphics();
  private readonly content = new Container();
  private widthPx = 300;
  private heightPx = 640;

  constructor(private readonly onChange: (waves: WaveDef[]) => void) {
    super();
    this.addChild(this.background, this.content);
  }

  setWaves(waves: WaveDef[]) {
    this.waves = waves.map(copyWave);
    if (this.selected >= this.waves.length) this.selected = Math.max(0, this.waves.length - 1);
    this.rebuild();
  }

  layout(x: number, y: number, width: number, height: number) {
    this.position.set(x, y);
    this.widthPx = width;
    this.heightPx = height;
    this.background.clear();
    this.background.roundRect(0, 0, width, height, 4);
    this.background.fill({ color: theme.hud, alpha: 0.96 });
    this.background.stroke({ width: 1, color: theme.gold, alpha: 0.28 });
    this.rebuild();
  }

  private rebuild() {
    for (const child of this.content.removeChildren()) child.destroy({ children: true });
    if (this.waves.length === 0) return;

    let y = 14;
    const title = label('Fale', 22, theme.parchment);
    title.position.set(14, y);
    this.content.addChild(title);
    y += 36;

    const count = label(String(this.waves.length), 18, theme.gold);
    count.anchor.set(0.5, 0.5);
    count.position.set(78, y + 16);
    this.content.addChild(
      this.step(14, y, () => this.removeWave()),
      count,
      this.step(108, y, () => this.addWave(), '+'),
    );
    y += 46;

    this.waves.forEach((_, index) => {
      const button = new MenuButton(
        `Fala ${index + 1}`,
        index === this.selected ? 'primary' : 'normal',
        () => {
          this.selected = index;
          this.rebuild();
        },
        Math.min(120, this.widthPx - 28),
        32,
      );
      button.position.set(14, y);
      this.content.addChild(button);
      y += 38;
    });

    y += 6;
    const wave = this.waves[this.selected];
    const heading = label(`Skład fali ${this.selected + 1}`, 16, theme.parchment);
    heading.position.set(14, y);
    this.content.addChild(heading);
    y += 28;

    wave.groups.forEach((group, index) => {
      const units = loadUnits();
      const enemy = units.find((item) => item.id === group.enemyId);
      const name = new MenuButton(enemy?.name ?? group.enemyId, 'normal', () => this.cycleEnemy(index), 118, 32);
      name.position.set(14, y);
      const countLabel = label(String(group.count), 16, theme.gold);
      countLabel.anchor.set(0.5, 0.5);
      countLabel.position.set(188, y + 16);
      const gapLabel = label(group.gap.toFixed(1), 14, theme.muted);
      gapLabel.anchor.set(0.5, 0.5);
      gapLabel.position.set(188, y + 48);
      this.content.addChild(
        name,
        this.step(142, y, () => this.changeCount(index, -1)),
        countLabel,
        this.step(210, y, () => this.changeCount(index, 1), '+'),
        this.step(142, y + 34, () => this.changeGap(index, -0.1)),
        gapLabel,
        this.step(210, y + 34, () => this.changeGap(index, 0.1), '+'),
      );
      if (wave.groups.length > 1) {
        const remove = new MenuButton('×', 'danger', () => this.removeGroup(index), 32, 32);
        remove.position.set(this.widthPx - 46, y);
        this.content.addChild(remove);
      }
      y += 74;
    });

    const add = new MenuButton('Dodaj grupę', 'normal', () => this.addGroup(), Math.min(180, this.widthPx - 28), 34);
    add.position.set(14, y);
    this.content.addChild(add);
    y += 46;

    const pause = label(`Pauza ${wave.delayAfter}s`, 15, theme.muted);
    pause.position.set(58, y + 6);
    this.content.addChild(
      this.step(14, y, () => this.changePause(-1)),
      pause,
      this.step(168, y, () => this.changePause(1), '+'),
    );
  }

  private step(x: number, y: number, onPress: () => void, caption = '−'): MenuButton {
    const button = new MenuButton(caption, 'normal', onPress, 36, 32);
    button.position.set(x, y);
    return button;
  }

  private addWave() {
    const previous = this.waves[this.waves.length - 1];
    this.waves.push(previous ? copyWave(previous) : { delayAfter: 4, groups: [{ enemyId: 'runner', count: 6, gap: 0.8 }] });
    this.selected = this.waves.length - 1;
    this.publish();
  }

  private removeWave() {
    if (this.waves.length <= 1) return;
    this.waves.splice(this.selected, 1);
    this.selected = Math.max(0, this.selected - 1);
    this.publish();
  }

  private addGroup() {
    this.waves[this.selected].groups.push({ enemyId: 'runner', count: 4, gap: 0.7 });
    this.publish();
  }

  private removeGroup(index: number) {
    const groups = this.waves[this.selected].groups;
    if (groups.length <= 1) return;
    groups.splice(index, 1);
    this.publish();
  }

  private cycleEnemy(index: number) {
    const group = this.waves[this.selected].groups[index];
    const units = loadUnits();
    const current = units.findIndex((enemy) => enemy.id === group.enemyId);
    group.enemyId = units[(current + 1) % units.length].id;
    this.publish();
  }

  private changeCount(index: number, delta: number) {
    const group = this.waves[this.selected].groups[index];
    group.count = Math.min(40, Math.max(1, group.count + delta));
    this.publish();
  }

  private changeGap(index: number, delta: number) {
    const group = this.waves[this.selected].groups[index];
    group.gap = Math.round(Math.min(3, Math.max(0.2, group.gap + delta)) * 10) / 10;
    this.publish();
  }

  private changePause(delta: number) {
    const wave = this.waves[this.selected];
    wave.delayAfter = Math.min(20, Math.max(0, wave.delayAfter + delta));
    this.publish();
  }

  private publish() {
    this.onChange(this.waves.map(copyWave));
    this.rebuild();
  }
}

function label(value: string, size: number, fill: number): Text {
  return new Text({
    text: value,
    style: { fontFamily: font.body, fontSize: size, fill, fontWeight: '600' },
  });
}

function copyWave(wave: WaveDef): WaveDef {
  return {
    delayAfter: wave.delayAfter,
    groups: wave.groups.map((group) => ({ ...group })),
  };
}
