import { Container, Text, TextStyle } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import type { Settings } from '../config/settings';
import { text } from '../i18n/pl';
import { Backdrop } from '../ui/Backdrop';
import { MenuButton } from '../ui/MenuButton';

export class OptionsScene implements Scene {
  readonly root = new Container();

  private readonly backdrop = new Backdrop();
  private readonly titleStyle = new TextStyle({
    fontFamily: font.display,
    fontSize: 42,
    fill: theme.ink,
    stroke: { color: 0xfff6e0, width: 4 },
    fontWeight: '700',
  });
  private readonly title = new Text({ text: text.optionsTitle, style: this.titleStyle });
  private readonly musicRow: ValueRow;
  private readonly sfxRow: ValueRow;
  private readonly fullscreenRow: ToggleRow;
  private readonly back: MenuButton;
  private armed = true;

  private readonly onFullscreenChange = () => {
    this.refresh();
  };

  constructor(private readonly ctx: AppContext) {
    this.musicRow = new ValueRow(text.music, () => this.changeVolume('music', -0.1), () =>
      this.changeVolume('music', 0.1),
    );
    this.sfxRow = new ValueRow(text.sfx, () => this.changeVolume('sfx', -0.1), () =>
      this.changeVolume('sfx', 0.1),
    );
    this.fullscreenRow = new ToggleRow(text.fullscreen, () => {
      void this.toggleFullscreen();
    });
    this.back = new MenuButton(text.back, 'normal', () => this.leave());
    this.title.anchor.set(0.5, 0);

    this.root.addChild(this.backdrop, this.title, this.musicRow, this.sfxRow, this.fullscreenRow, this.back);
    this.refresh();
  }

  enter() {
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    this.refresh();
  }

  exit() {
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
  }

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') this.leave();
  }

  resize(width: number, height: number) {
    this.backdrop.resize(width, height);
    const rowWidth = Math.min(480, width - 48);
    const buttonWidth = Math.min(320, rowWidth);
    this.back.setWidth(buttonWidth);
    this.musicRow.layout(rowWidth);
    this.sfxRow.layout(rowWidth);
    this.fullscreenRow.layout(rowWidth);

    const gap = height < 680 ? 12 : 16;
    const block = this.title.height + 28 + 46 * 3 + gap * 2 + 28 + this.back.boxHeight;
    let y = Math.max(24, (height - block) / 2);

    this.title.position.set(width / 2, y);
    y += this.title.height + 28;

    const x = (width - rowWidth) / 2;
    for (const row of [this.musicRow, this.sfxRow, this.fullscreenRow]) {
      row.position.set(x, y);
      y += 46 + gap;
    }

    y += 12;
    this.back.position.set((width - buttonWidth) / 2, y);
  }

  private refresh() {
    const settings = this.ctx.settings.get();
    this.musicRow.setValue(percent(settings.music));
    this.sfxRow.setValue(percent(settings.sfx));
    if (!document.fullscreenEnabled) {
      this.fullscreenRow.setValue(text.unavailable);
      return;
    }
    this.fullscreenRow.setValue(document.fullscreenElement ? text.on : text.off);
  }

  private changeVolume(key: keyof Settings, delta: number) {
    const current = this.ctx.settings.get()[key];
    const next = Math.round((current + delta) * 10) / 10;
    this.ctx.settings.update({ [key]: next });
    this.ctx.audio.applyVolumes();
    this.ctx.audio.click();
    this.refresh();
  }

  private async toggleFullscreen() {
    if (!document.fullscreenEnabled) return;
    this.ctx.audio.click();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      console.warn('Pełny ekran jest niedostępny.', error);
    }
    this.refresh();
  }

  private leave() {
    if (!this.armed) return;
    this.armed = false;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('menu'));
  }
}

class ValueRow extends Container {
  private readonly labelText: Text;
  private readonly valueText: Text;
  private readonly minus: MenuButton;
  private readonly plus: MenuButton;

  constructor(label: string, onMinus: () => void, onPlus: () => void) {
    super();
    this.labelText = new Text({
      text: label,
      style: { fontFamily: font.body, fontSize: 20, fill: theme.ink, fontWeight: '600' },
    });
    this.labelText.anchor.set(0, 0.5);
    this.valueText = new Text({
      text: '',
      style: { fontFamily: font.body, fontSize: 18, fill: 0x8a4b16, fontWeight: '600' },
    });
    this.valueText.anchor.set(0.5);
    this.minus = new MenuButton('−', 'normal', onMinus, 46, 46);
    this.plus = new MenuButton('+', 'normal', onPlus, 46, 46);
    this.addChild(this.labelText, this.minus, this.valueText, this.plus);
  }

  setValue(value: string) {
    this.valueText.text = value;
  }

  layout(width: number) {
    const plusX = width - 46;
    const valueX = plusX - 40;
    const minusX = valueX - 40 - 46;
    this.labelText.position.set(0, 23);
    this.minus.position.set(minusX, 0);
    this.valueText.position.set(valueX, 23);
    this.plus.position.set(plusX, 0);
  }
}

class ToggleRow extends Container {
  private readonly labelText: Text;
  private readonly button: MenuButton;

  constructor(label: string, onPress: () => void) {
    super();
    this.labelText = new Text({
      text: label,
      style: { fontFamily: font.body, fontSize: 20, fill: theme.ink, fontWeight: '600' },
    });
    this.labelText.anchor.set(0, 0.5);
    this.button = new MenuButton(text.off, 'normal', onPress, 156, 46);
    this.addChild(this.labelText, this.button);
  }

  setValue(value: string) {
    this.button.setLabel(value);
  }

  layout(width: number) {
    this.button.setWidth(156);
    this.button.position.set(width - 156, 0);
    this.labelText.position.set(0, 23);
  }
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
