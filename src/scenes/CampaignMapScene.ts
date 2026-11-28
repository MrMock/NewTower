import { Circle, Container, Graphics, Text } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import { campaignNodes, getMission, isMissionOpen, type MissionNode } from '../data/campaignMap';
import { getFaction } from '../data/factions';
import { text } from '../i18n/pl';
import { drawCampaignTerrain, drawRoad, type MapArea } from '../ui/campaignTerrain';
import { MenuButton } from '../ui/MenuButton';

const headerHeight = 68;
const barHeight = 108;

export class CampaignMapScene implements Scene {
  readonly root = new Container();

  private readonly terrain = new Graphics();
  private readonly road = new Graphics();
  private readonly chrome = new Graphics();
  private readonly compass = new Text({
    text: 'N',
    style: { fontFamily: font.body, fontSize: 12, fill: theme.gold, fontWeight: '600' },
  });
  private readonly title = new Text({
    text: text.campaignTitle,
    style: { fontFamily: font.display, fontSize: 26, fill: theme.parchment },
  });
  private readonly factionLabel = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: theme.gold, fontWeight: '600' },
  });
  private readonly detailName = new Text({
    text: '',
    style: { fontFamily: font.display, fontSize: 22, fill: theme.parchment },
  });
  private readonly detailBody = new Text({
    text: '',
    style: {
      fontFamily: font.body,
      fontSize: 15,
      fill: theme.muted,
      wordWrap: true,
      wordWrapWidth: 420,
    },
  });
  private readonly back: MenuButton;
  private readonly skillsButton: MenuButton;
  private readonly fightButton: MenuButton;
  private readonly pins: MissionPin[];
  private selectedId: string;
  private time = 0;
  private area: MapArea = { x: 24, y: 84, w: 400, h: 300 };
  private leaving = false;

  constructor(private readonly ctx: AppContext) {
    const faction = getFaction(ctx.campaign.faction);
    this.factionLabel.text = faction?.name ?? '';
    if (faction) this.factionLabel.style.fill = faction.color;

    this.selectedId =
      ctx.campaign.missionId && getMission(ctx.campaign.missionId)
        ? ctx.campaign.missionId
        : (campaignNodes.find((node) => isMissionOpen(node, ctx.campaign.cleared))?.id ??
          campaignNodes[0].id);

    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.skillsButton = new MenuButton(text.skills, 'normal', () => this.openSkills(), 148, 40);
    this.fightButton = new MenuButton(text.fight, 'primary', () => this.fight(), 156, 44);
    this.pins = campaignNodes.map(
      (node) => new MissionPin(node, () => this.onPin(node.id)),
    );

    this.title.anchor.set(0.5, 0.5);
    this.factionLabel.anchor.set(1, 0.5);
    this.compass.anchor.set(0.5, 0);
    this.terrain.eventMode = 'none';
    this.road.eventMode = 'none';
    this.chrome.eventMode = 'none';

    this.root.addChild(
      this.terrain,
      this.road,
      ...this.pins,
      this.compass,
      this.chrome,
      this.title,
      this.factionLabel,
      this.detailName,
      this.detailBody,
      this.back,
      this.skillsButton,
      this.fightButton,
    );
    this.refreshDetail();
  }

  enter() {}

  exit() {}

  update(dt: number) {
    this.time += dt;
    this.drawPins();
  }

  onKey(key: string) {
    if (key === 'Escape') this.leave();
    if (key === 'Enter') this.fight();
  }

  resize(width: number, height: number) {
    const margin = width < 640 ? 16 : 28;
    this.area = {
      x: margin,
      y: headerHeight + 16,
      w: Math.max(40, width - margin * 2),
      h: Math.max(40, height - headerHeight - barHeight - 28),
    };

    const faction = getFaction(this.ctx.campaign.faction);
    drawCampaignTerrain(this.terrain, this.area, faction?.color ?? theme.gold);
    this.compass.position.set(this.area.x + 26, this.area.y + 2);

    const points = campaignNodes.map((node) => ({
      x: this.area.x + node.x * this.area.w,
      y: this.area.y + node.y * this.area.h,
    }));
    drawRoad(this.road, points);
    this.drawPins();

    this.chrome.clear();
    this.chrome.rect(0, 0, width, headerHeight);
    this.chrome.fill({ color: theme.hud, alpha: 0.96 });
    this.chrome.moveTo(0, headerHeight);
    this.chrome.lineTo(width, headerHeight);
    this.chrome.stroke({ width: 1, color: faction?.color ?? theme.gold, alpha: 0.45 });
    this.chrome.rect(0, height - barHeight, width, barHeight);
    this.chrome.fill({ color: theme.hud, alpha: 0.96 });
    this.chrome.moveTo(0, height - barHeight);
    this.chrome.lineTo(width, height - barHeight);
    this.chrome.stroke({ width: 1, color: theme.gold, alpha: 0.28 });

    this.back.position.set(16, 14);
    this.skillsButton.position.set(width - this.skillsButton.boxWidth - 16, 14);
    const compact = width < 680;
    this.title.visible = !compact;
    this.title.position.set(width / 2, headerHeight / 2);
    if (compact) {
      this.factionLabel.anchor.set(0, 0.5);
      this.factionLabel.position.set(this.back.boxWidth + 28, headerHeight / 2);
      const factionRight = this.factionLabel.x + this.factionLabel.width;
      this.factionLabel.visible = factionRight < this.skillsButton.x - 10;
    } else {
      this.factionLabel.visible = true;
      this.factionLabel.anchor.set(1, 0.5);
      this.factionLabel.position.set(this.skillsButton.x - 14, headerHeight / 2);
      const titleRight = width / 2 + this.title.width / 2;
      const factionLeft = this.factionLabel.x - this.factionLabel.width;
      this.title.visible = titleRight < factionLeft - 12;
    }

    this.detailName.position.set(22, height - barHeight + 18);
    this.detailBody.position.set(22, height - barHeight + 50);
    this.fightButton.position.set(width - this.fightButton.boxWidth - 18, height - barHeight + 32);
    this.refreshDetail();
  }

  private drawPins() {
    const showNames = this.area.w >= 760;
    const radius = Math.max(15, Math.min(22, this.area.w * 0.02));
    this.pins.forEach((pin, index) => {
      const node = campaignNodes[index];
      pin.position.set(this.area.x + node.x * this.area.w, this.area.y + node.y * this.area.h);
      pin.redraw({
        radius,
        showName: showNames,
        selected: node.id === this.selectedId,
        open: isMissionOpen(node, this.ctx.campaign.cleared),
        time: this.time,
      });
    });
  }

  private onPin(id: string) {
    if (this.leaving) return;
    if (this.selectedId === id) {
      this.fight();
      return;
    }
    this.ctx.audio.click();
    this.selectedId = id;
    this.refreshDetail();
    this.drawPins();
  }

  private refreshDetail() {
    const node = getMission(this.selectedId) ?? campaignNodes[0];
    const open = isMissionOpen(node, this.ctx.campaign.cleared);
    this.detailName.text = node.name;
    this.detailBody.text = open ? node.blurb : `${node.blurb} ${text.lockedHint}`;
    this.fightButton.visible = open;
    const barWidth = this.fightButton.position.x > 0 ? this.fightButton.position.x - 36 : 420;
    this.detailBody.style.wordWrapWidth = Math.max(160, open ? barWidth : barWidth + 140);
  }

  private openSkills() {
    if (this.leaving || !this.ctx.campaign.faction) return;
    this.leaving = true;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('skills'));
  }

  private fight() {
    if (this.leaving) return;
    const node = getMission(this.selectedId);
    if (!node || !isMissionOpen(node, this.ctx.campaign.cleared)) return;
    this.leaving = true;
    this.ctx.campaign.missionId = node.id;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('game'));
  }

  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('factions'));
  }
}

class MissionPin extends Container {
  private readonly art = new Graphics();
  private readonly numberText: Text;
  private readonly nameText: Text;
  private radius = 16;

  constructor(
    node: MissionNode,
    onPick: () => void,
  ) {
    super();
    const index = campaignNodes.findIndex((item) => item.id === node.id) + 1;
    this.numberText = new Text({
      text: String(index),
      style: { fontFamily: font.body, fontSize: 16, fill: theme.parchment, fontWeight: '600' },
    });
    this.nameText = new Text({
      text: node.name,
      style: { fontFamily: font.body, fontSize: 13, fill: theme.parchment, fontWeight: '600' },
    });
    this.numberText.anchor.set(0.5);
    this.nameText.anchor.set(0.5, 0);
    this.numberText.eventMode = 'none';
    this.nameText.eventMode = 'none';
    this.art.eventMode = 'none';
    this.addChild(this.art, this.numberText, this.nameText);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', (event) => {
      event.stopPropagation();
      onPick();
    });
  }

  redraw(options: {
    radius: number;
    showName: boolean;
    selected: boolean;
    open: boolean;
    time: number;
  }) {
    this.radius = options.radius;
    const pulse = options.open ? 2 + Math.sin(options.time * 3) * 2 : 0;
    const ring = options.radius + (options.selected ? 8 : 4) + pulse;
    const art = this.art;
    art.clear();
    if (options.open || options.selected) {
      art.circle(0, 0, ring);
      art.stroke({
        width: 2,
        color: theme.gold,
        alpha: options.open ? 0.85 : 0.4,
      });
    }
    art.circle(0, 0, options.radius);
    art.fill(options.selected ? 0x3a3224 : options.open ? 0x2a2418 : 0x161410);
    art.stroke({
      width: options.selected ? 2.5 : 1.5,
      color: options.open ? theme.gold : 0x6a6256,
    });

    this.numberText.position.set(0, 0);
    this.numberText.style.fill = options.open ? theme.parchment : theme.muted;
    this.nameText.visible = options.showName;
    this.nameText.position.set(0, options.radius + 8);
    this.hitArea = new Circle(0, 0, options.radius + 10);
  }
}
