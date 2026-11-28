import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import { buildingTabs, buildingsIn, costLine, type BuildingDef, type BuildingTab } from '../data/buildings';
import { font, theme } from '../config/theme';
import { drawBuildingIcon } from './buildingIcon';

export class BuildPanel extends Container {
  private tab: BuildingTab = 'attack';
  private readonly chrome = new Graphics();
  private readonly tabRow = new Container();
  private readonly cards = new Container();
  private readonly chips: TabChip[] = [];
  private readonly selectionText: Text;
  private readonly removeButton: Container;
  private readonly removeLabel: Text;
  private widthPx = 260;
  private heightPx = 400;

  constructor(
    private readonly onDragStart: (def: BuildingDef, globalX: number, globalY: number) => void,
    private readonly onRemove: () => void,
  ) {
    super();
    this.selectionText = new Text({
      text: 'Przeciągnij budynek na wolne pole.',
      style: {
        fontFamily: font.body,
        fontSize: 13,
        fill: theme.muted,
        wordWrap: true,
        wordWrapWidth: 220,
      },
    });
    this.removeLabel = new Text({
      text: 'Zdejmij',
      style: { fontFamily: font.body, fontSize: 15, fill: theme.parchment, fontWeight: '600' },
    });
    this.removeLabel.anchor.set(0.5);
    this.removeButton = new Container();
    this.removeButton.addChild(new Graphics(), this.removeLabel);
    this.removeButton.eventMode = 'static';
    this.removeButton.cursor = 'pointer';
    this.removeButton.visible = false;
    this.removeButton.on('pointertap', (event) => {
      event.stopPropagation();
      this.onRemove();
    });
    this.addChild(this.chrome, this.tabRow, this.cards, this.selectionText, this.removeButton);

    for (const entry of buildingTabs) {
      const chip = new TabChip(entry.label, () => {
        this.tab = entry.id;
        this.layout(this.position.x, this.position.y, this.widthPx, this.heightPx);
      });
      this.chips.push(chip);
      this.tabRow.addChild(chip);
    }
  }

  layout(x: number, y: number, width: number, height: number) {
    this.position.set(x, y);
    this.widthPx = width;
    this.heightPx = height;
    const tabH = 36;
    const gap = 5;
    const tabW = (width - gap * (this.chips.length - 1)) / this.chips.length;

    this.chrome.clear();
    this.chrome.roundRect(0, tabH - 1, width, height - tabH + 1, 4);
    this.chrome.fill({ color: theme.hud, alpha: 0.96 });
    this.chrome.stroke({ width: 1, color: theme.gold, alpha: 0.28 });

    this.chips.forEach((chip, index) => {
      const id = buildingTabs[index].id;
      chip.position.set(index * (tabW + gap), 0);
      chip.redraw(tabW, tabH, this.tab === id);
    });

    for (const child of this.cards.removeChildren()) {
      child.destroy({ children: true });
    }
    const list = buildingsIn(this.tab);
    const cardTop = tabH + 10;
    list.forEach((def, index) => {
      const card = new BuildingCard(def, width - 16, (globalX, globalY) => this.onDragStart(def, globalX, globalY));
      card.position.set(8, cardTop + index * 86);
      this.cards.addChild(card);
    });

    this.selectionText.style.wordWrapWidth = width - 20;
    this.selectionText.position.set(10, height - 78);
    this.paintRemove(width - 16, 36);
    this.removeButton.position.set(8, height - 46);
  }

  showSelection(def: BuildingDef | null) {
    this.removeButton.visible = def !== null;
    this.selectionText.text = def
      ? `${def.name}. Zdejmij odda połowę złota i kamienia.`
      : 'Przeciągnij budynek na wolne pole, nie na drogę.';
  }

  private paintRemove(width: number, height: number) {
    const art = this.removeButton.children[0] as Graphics;
    art.clear();
    art.roundRect(0, 0, width, height, 3);
    art.fill(0x2a1d1a);
    art.stroke({ width: 1, color: 0xb07a68, alpha: 0.9 });
    this.removeLabel.position.set(width / 2, height / 2);
    this.removeButton.hitArea = new Rectangle(0, 0, width, height);
  }
}

class TabChip extends Container {
  private readonly art = new Graphics();
  private readonly captionText: Text;

  constructor(caption: string, onPick: () => void) {
    super();
    this.captionText = new Text({
      text: caption,
      style: { fontFamily: font.body, fontSize: 14, fill: theme.parchment, fontWeight: '600' },
    });
    this.captionText.anchor.set(0.5, 0.5);
    this.captionText.eventMode = 'none';
    this.addChild(this.art, this.captionText);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', (event) => {
      event.stopPropagation();
      onPick();
    });
  }

  redraw(width: number, height: number, active: boolean) {
    const art = this.art;
    art.clear();
    const top = active ? 0 : 6;
    art.roundRect(0, top, width, height - top + 2, 3);
    art.fill(active ? 0x8f5c36 : 0x5c3a22);
    art.stroke({ width: 1, color: theme.gold, alpha: active ? 0.7 : 0.25 });
    this.captionText.position.set(width / 2, top + (height - top) / 2);
    this.captionText.style.fill = active ? theme.parchment : theme.muted;
    this.hitArea = new Rectangle(0, 0, width, height);
  }
}

class BuildingCard extends Container {
  private readonly art = new Graphics();
  private hovered = false;

  constructor(
    private readonly def: BuildingDef,
    private readonly widthPx: number,
    onDrag: (globalX: number, globalY: number) => void,
  ) {
    super();
    const icon = new Graphics();
    drawBuildingIcon(icon, def, 36);
    icon.position.set(28, 36);
    icon.eventMode = 'none';

    const name = new Text({
      text: def.name,
      style: { fontFamily: font.body, fontSize: 16, fill: theme.parchment, fontWeight: '600' },
    });
    name.position.set(52, 10);
    name.eventMode = 'none';

    const cost = new Text({
      text: costLine(def),
      style: { fontFamily: font.body, fontSize: 13, fill: theme.gold },
    });
    cost.position.set(52, 32);
    cost.eventMode = 'none';

    const blurb = new Text({
      text: def.blurb,
      style: { fontFamily: font.body, fontSize: 12, fill: theme.muted, wordWrap: true, wordWrapWidth: widthPx - 64 },
    });
    blurb.position.set(52, 52);
    blurb.eventMode = 'none';

    this.addChild(this.art, icon, name, cost, blurb);
    this.eventMode = 'static';
    this.cursor = 'grab';
    this.hitArea = new Rectangle(0, 0, widthPx, 80);
    this.on('pointerover', () => {
      this.hovered = true;
      this.paint();
    });
    this.on('pointerout', () => {
      this.hovered = false;
      this.paint();
    });
    this.on('pointerdown', (event: FederatedPointerEvent) => {
      event.stopPropagation();
      onDrag(event.global.x, event.global.y);
    });
    this.paint();
  }

  private paint() {
    this.art.clear();
    this.art.roundRect(0, 0, this.widthPx, 80, 4);
    this.art.fill(this.hovered ? 0xa06b40 : 0x8f5c36);
    this.art.stroke({ width: 1, color: this.def.color, alpha: this.hovered ? 0.9 : 0.35 });
  }
}
