import { Container, Graphics, Rectangle, Text, TextStyle } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import { factions, type FactionDef } from '../data/factions';
import { text } from '../i18n/pl';
import { drawEmblem } from '../ui/emblems';
import { MenuButton } from '../ui/MenuButton';

const headerHeight = 72;

export class FactionScene implements Scene {
  readonly root = new Container();

  private readonly header = new Graphics();
  private readonly titleStyle = new TextStyle({
    fontFamily: font.body,
    fontSize: 28,
    fill: theme.parchment,
    fontWeight: '600',
    letterSpacing: 0.6,
  });
  private readonly title = new Text({ text: text.chooseFaction, style: this.titleStyle });
  private readonly back: MenuButton;
  private readonly columns: FactionColumn[];
  private armed = true;

  constructor(private readonly ctx: AppContext) {
    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.title.anchor.set(0.5, 0.5);
    this.columns = factions.map(
      (faction, index) => new FactionColumn(faction, () => this.pick(index)),
    );
    this.root.addChild(this.header, ...this.columns, this.title, this.back);
  }

  enter() {}

  exit() {}

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') this.leave();
    if (key === '1') this.pick(0);
    if (key === '2') this.pick(1);
    if (key === '3') this.pick(2);
  }

  resize(width: number, height: number) {
    this.header.clear();
    this.header.rect(0, 0, width, headerHeight);
    this.header.fill({ color: theme.hud, alpha: 0.96 });
    this.header.moveTo(0, headerHeight);
    this.header.lineTo(width, headerHeight);
    this.header.stroke({ width: 1, color: theme.gold, alpha: 0.35 });

    this.back.position.set(16, 16);
    let titleSize = width < 720 ? 20 : 28;
    this.titleStyle.fontSize = titleSize;
    while (this.title.width > width - 180 && titleSize > 16) {
      titleSize -= 2;
      this.titleStyle.fontSize = titleSize;
    }
    this.title.position.set(width / 2, headerHeight / 2);

    const columnWidth = width / this.columns.length;
    const columnHeight = Math.max(0, height - headerHeight);
    this.columns.forEach((column, index) => {
      column.layout(index * columnWidth, headerHeight, columnWidth, columnHeight);
    });
  }

  private pick(index: number) {
    if (!this.armed) return;
    const faction = factions[index];
    if (!faction) return;
    this.armed = false;
    this.ctx.campaign.faction = faction.id;
    this.ctx.campaign.missionId = null;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('campaign'));
  }

  private leave() {
    if (!this.armed) return;
    this.armed = false;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('menu'));
  }
}

class FactionColumn extends Container {
  private readonly background = new Graphics();
  private readonly art = new Graphics();
  private readonly nameText: Text;
  private readonly motto: Text;
  private hovered = false;

  constructor(
    private readonly faction: FactionDef,
    onPick: () => void,
  ) {
    super();
    this.nameText = new Text({
      text: faction.name,
      style: {
        fontFamily: font.display,
        fontSize: 26,
        fill: theme.parchment,
        align: 'center',
      },
    });
    this.motto = new Text({
      text: faction.motto,
      style: {
        fontFamily: font.body,
        fontSize: 16,
        fill: theme.muted,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 200,
      },
    });
    this.nameText.anchor.set(0.5, 1);
    this.motto.anchor.set(0.5, 0);
    this.nameText.eventMode = 'none';
    this.motto.eventMode = 'none';
    this.art.eventMode = 'none';
    this.addChild(this.background, this.art, this.nameText, this.motto);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointerover', () => {
      this.hovered = true;
      this.paint();
    });
    this.on('pointerout', () => {
      this.hovered = false;
      this.paint();
    });
    this.on('pointertap', (event) => {
      event.stopPropagation();
      onPick();
    });
  }

  private widthPx = 1;
  private heightPx = 1;

  layout(x: number, y: number, width: number, height: number) {
    this.position.set(x, y);
    this.widthPx = width;
    this.heightPx = height;
    this.hitArea = new Rectangle(0, 0, width, height);
    const nameSize = width < 220 ? 18 : width < 360 ? 24 : 32;
    this.nameText.style.fontSize = nameSize;
    this.motto.style.fontSize = width < 220 ? 13 : 16;
    this.motto.style.wordWrapWidth = Math.max(40, width - 28);
    this.nameText.position.set(width / 2, height - 58);
    this.motto.position.set(width / 2, height - 48);
    this.paint();
  }

  private paint() {
    const { faction, widthPx: width, heightPx: height } = this;
    const background = this.background;
    background.clear();
    background.rect(0, 0, width, height);
    background.fill(this.hovered ? faction.inkHover : faction.ink);
    background.rect(0, 0, width, 5);
    background.fill(faction.color);
    if (this.hovered) {
      background.rect(0, 0, width, height);
      background.stroke({ width: 2, color: faction.color, alpha: 0.95 });
    }

    const textBlock = 110;
    const artHeight = Math.max(40, height - textBlock);
    const emblem = Math.min(width * 0.72, artHeight * 0.78);
    drawEmblem(this.art, faction.id, width / 2, artHeight * 0.52, emblem);
  }
}
