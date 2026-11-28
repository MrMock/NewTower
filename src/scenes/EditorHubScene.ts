import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import type { SceneId } from '../core/SceneManager';
import { font, theme } from '../config/theme';
import { text } from '../i18n/pl';
import { MenuButton } from '../ui/MenuButton';

export class EditorHubScene implements Scene {
  readonly root = new Container();

  private readonly backdrop = new Graphics();
  private readonly titleStyle = new TextStyle({
    fontFamily: font.display,
    fontSize: 48,
    fill: theme.parchment,
    fontWeight: '700',
  });
  private readonly title = new Text({ text: text.editor, style: this.titleStyle });
  private readonly back: MenuButton;
  private readonly mapButton: MenuButton;
  private readonly unitButton: MenuButton;
  private readonly factionButton: MenuButton;
  private armed = true;

  constructor(private readonly ctx: AppContext) {
    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.mapButton = new MenuButton(text.editorMap, 'primary', () => this.go('map-editor'), 320, 52);
    this.unitButton = new MenuButton(text.editorUnits, 'normal', () => this.go('unit-editor'), 320, 52);
    this.factionButton = new MenuButton(text.editorFactions, 'normal', () => this.go('faction-editor'), 320, 52);
    this.title.anchor.set(0.5, 0);
    this.root.addChild(this.backdrop, this.title, this.back, this.mapButton, this.unitButton, this.factionButton);
  }

  enter() {
    this.armed = true;
  }

  exit() {}

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') this.leave();
  }

  resize(width: number, height: number) {
    this.backdrop.clear();
    this.backdrop.rect(0, 0, width, height);
    this.backdrop.fill(theme.hud);
    this.back.position.set(16, 16);
    const buttonWidth = Math.min(320, width - 48);
    for (const button of [this.mapButton, this.unitButton, this.factionButton]) button.setWidth(buttonWidth);
    this.titleStyle.fontSize = width < 700 ? 36 : 48;
    const block = this.title.height + 36 + buttonWidth * 0 + 52 * 3 + 16 * 2;
    let y = Math.max(80, (height - block) / 2);
    this.title.position.set(width / 2, y);
    y += this.title.height + 36;
    const x = (width - buttonWidth) / 2;
    for (const button of [this.mapButton, this.unitButton, this.factionButton]) {
      button.position.set(x, y);
      y += 68;
    }
  }

  private go(id: SceneId) {
    if (!this.armed) return;
    this.armed = false;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go(id));
  }

  private leave() {
    if (!this.armed) return;
    this.armed = false;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('menu'));
  }
}
