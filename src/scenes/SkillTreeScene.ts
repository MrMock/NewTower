import { Circle, Container, Graphics, Text } from 'pixi.js';
import type { AppContext } from '../core/context';
import { font, theme } from '../config/theme';
import type { FactionDef } from '../data/factions';
import { getFaction } from '../data/factions';
import { skillTreeFor, type ResolvedSkillNode } from '../data/skills';
import { skillLibrary } from '../data/skills';
import { text } from '../i18n/pl';
import type { Scene } from '../core/Scene';
import { MenuButton } from '../ui/MenuButton';

const headerHeight = 68;
const footerHeight = 118;

export class SkillTreeScene implements Scene {
  readonly root = new Container();

  private readonly faction: FactionDef;
  private readonly nodes: ResolvedSkillNode[];
  private readonly byId = new Map<string, ResolvedSkillNode>();
  private readonly edges = new Graphics();
  private readonly header = new Graphics();
  private readonly title = new Text({
    text: text.skillsTitle,
    style: { fontFamily: font.display, fontSize: 26, fill: theme.parchment },
  });
  private readonly factionLabel = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: theme.gold, fontWeight: '600' },
  });
  private readonly pointsLabel = new Text({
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
      wordWrapWidth: 520,
    },
  });
  private readonly back: MenuButton;
  private readonly learnButton: MenuButton;
  private readonly dots: SkillDot[];
  private readonly spots = new Map<string, { x: number; y: number }>();
  private selectedId = 'core';
  private leaving = false;
  private time = 0;

  constructor(private readonly ctx: AppContext) {
    this.faction = getFaction(ctx.campaign.faction) ?? {
      id: 'dwarf',
      name: '',
      motto: '',
      color: theme.gold,
      ink: theme.bg,
      inkHover: theme.bg,
    };
    this.nodes = skillTreeFor(this.faction.id);
    for (const node of this.nodes) this.byId.set(node.id, node);

    this.factionLabel.text = this.faction.name;
    this.factionLabel.style.fill = this.faction.color;
    this.title.anchor.set(0.5, 0.5);
    this.factionLabel.anchor.set(1, 0.5);
    this.pointsLabel.anchor.set(1, 0);
    this.edges.eventMode = 'none';
    this.header.eventMode = 'none';

    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.learnButton = new MenuButton(text.learnSkill, 'primary', () => this.learn(), 156, 44);
    this.dots = this.nodes.map((node) => new SkillDot(node, () => this.select(node.id)));

    this.root.addChild(
      this.edges,
      ...this.dots,
      this.header,
      this.title,
      this.factionLabel,
      this.pointsLabel,
      this.detailName,
      this.detailBody,
      this.back,
      this.learnButton,
    );
  }

  enter() {}

  exit() {}

  update(dt: number) {
    this.time += dt;
    this.paintDots();
  }

  onKey(key: string) {
    if (key === 'Escape') this.leave();
    if (key === 'Enter') this.learn();
  }

  resize(width: number, height: number) {
    this.layoutNodes(width, height);
    this.paintEdges();
    this.paintDots();

    this.header.clear();
    this.header.rect(0, 0, width, headerHeight);
    this.header.fill({ color: theme.hud, alpha: 0.96 });
    this.header.moveTo(0, headerHeight);
    this.header.lineTo(width, headerHeight);
    this.header.stroke({ width: 1, color: this.faction.color, alpha: 0.55 });
    this.header.rect(0, height - footerHeight, width, footerHeight);
    this.header.fill({ color: theme.hud, alpha: 0.96 });
    this.header.moveTo(0, height - footerHeight);
    this.header.lineTo(width, height - footerHeight);
    this.header.stroke({ width: 1, color: theme.gold, alpha: 0.28 });

    this.back.position.set(16, 14);
    this.title.position.set(width / 2, headerHeight / 2);
    this.factionLabel.position.set(width - 22, headerHeight / 2);
    const titleRight = width / 2 + this.title.width / 2;
    const factionLeft = this.factionLabel.x - this.factionLabel.width;
    this.title.visible = titleRight < factionLeft - 16 && this.back.boxWidth + 24 < width / 2 - this.title.width / 2;

    this.detailName.position.set(22, height - footerHeight + 18);
    this.detailBody.position.set(22, height - footerHeight + 52);
    this.learnButton.position.set(width - this.learnButton.boxWidth - 18, height - footerHeight + 52);
    this.pointsLabel.position.set(width - 22, height - footerHeight + 16);
    this.detailBody.style.wordWrapWidth = Math.max(160, this.learnButton.x - 40);
    this.refreshDetail();
  }

  private layoutNodes(width: number, height: number) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const node of this.nodes) {
      minX = Math.min(minX, node.x);
      maxX = Math.max(maxX, node.x);
      minY = Math.min(minY, node.y);
      maxY = Math.max(maxY, node.y);
    }
    const spanX = Math.max(0.01, maxX - minX);
    const spanY = Math.max(0.01, maxY - minY);
    const padX = 64;
    const padY = 30;
    const availW = Math.max(40, width - padX * 2);
    const availH = Math.max(40, height - headerHeight - footerHeight - padY * 2);
    const scale = Math.min(availW / spanX, availH / spanY);
    const usedW = spanX * scale;
    const usedH = spanY * scale;
    const originX = (width - usedW) / 2;
    const originY = headerHeight + padY + (availH - usedH) / 2;

    for (const node of this.nodes) {
      this.spots.set(node.id, {
        x: originX + (node.x - minX) * scale,
        y: originY + (node.y - minY) * scale,
      });
    }
  }

  private paintEdges() {
    const art = this.edges;
    art.clear();
    for (const node of this.nodes) {
      const spot = this.spots.get(node.id);
      if (!spot) continue;
      for (const parentId of node.requires) {
        const parent = this.spots.get(parentId);
        if (!parent) continue;
        art.moveTo(parent.x, parent.y);
        art.lineTo(spot.x, spot.y);
        art.stroke({
          width: node.kind === 'branch' ? 5 : 2.5,
          color: node.kind === 'branch' ? this.faction.color : 0x5c4632,
          alpha: node.kind === 'branch' ? 0.95 : 0.55,
          cap: 'round',
        });
      }
    }
  }

  private paintDots() {
    const known = this.known();
    for (const dot of this.dots) {
      const spot = this.spots.get(dot.node.id);
      if (spot) dot.position.set(spot.x, spot.y);
      dot.redraw({
        state: this.stateOf(dot.node, known),
        selected: dot.node.id === this.selectedId,
        color: this.faction.color,
        time: this.time,
      });
    }
  }

  private refreshDetail() {
    const node = this.byId.get(this.selectedId) ?? this.nodes[0];
    const known = this.known();
    const ready = this.canLearn(node, known);
    const tag = node.kind === 'base' ? text.skillTrunk : text.skillBranch;
    this.detailName.text = `${node.name}  ·  ${tag}`;
    this.detailBody.text = this.describe(node, known);
    this.learnButton.visible = ready;
    const general = this.pointsLeft(known, 'general');
    const factionPoints = this.pointsLeft(known, 'faction');
    this.pointsLabel.text = `${text.generalPoints} ${general}\n${text.factionPoints} ${factionPoints}`;
  }

  private describe(node: ResolvedSkillNode, known: Set<string>): string {
    if (known.has(node.id)) return node.effect;
    const missing = node.requires
      .filter((id) => !known.has(id))
      .map((id) => this.byId.get(id)?.name ?? id);
    if (missing.length > 0) return `${node.effect} ${text.skillNeed}: ${missing.join(', ')}.`;
    const poolName = node.pool === 'general' ? text.generalPoints : text.factionPoints;
    if (this.pointsLeft(known, node.pool) < node.cost) {
      return `${node.effect} Brak punktów (${poolName.toLowerCase()}, koszt ${node.cost}).`;
    }
    return `${node.effect} Koszt: ${node.cost} (${poolName.toLowerCase()}).`;
  }

  private select(id: string) {
    if (this.leaving || this.selectedId === id) return;
    this.selectedId = id;
    this.ctx.audio.click();
    this.refreshDetail();
    this.paintDots();
  }

  private learn() {
    if (this.leaving) return;
    const node = this.byId.get(this.selectedId);
    const known = this.known();
    if (!node || !this.canLearn(node, known)) return;
    this.ctx.campaign.rememberSkill(this.faction.id, node.id);
    this.ctx.audio.click();
    this.refreshDetail();
    this.paintDots();
  }

  private known(): Set<string> {
    return this.ctx.campaign.skillsOf(this.faction.id);
  }

  private pointsLeft(known: Set<string>, pool: 'general' | 'faction'): number {
    const library = skillLibrary();
    const budget = pool === 'general' ? library.generalPool : (library.factionPools[this.faction.id] ?? 0);
    let spent = 0;
    for (const node of this.nodes) {
      if (known.has(node.id) && node.pool === pool) spent += node.cost;
    }
    return Math.max(0, budget - spent);
  }

  private canLearn(node: ResolvedSkillNode, known: Set<string>): boolean {
    if (known.has(node.id)) return false;
    if (node.requires.some((id) => !known.has(id))) return false;
    return this.pointsLeft(known, node.pool) >= node.cost;
  }

  private stateOf(node: ResolvedSkillNode, known: Set<string>): SkillState {
    if (known.has(node.id)) return 'learned';
    if (node.requires.every((id) => known.has(id)) && this.pointsLeft(known, node.pool) >= node.cost) return 'ready';
    return 'locked';
  }

  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('campaign'));
  }
}

type SkillState = 'learned' | 'ready' | 'locked';

class SkillDot extends Container {
  private readonly art = new Graphics();

  constructor(
    readonly node: ResolvedSkillNode,
    onPick: () => void,
  ) {
    super();
    this.art.eventMode = 'none';
    this.addChild(this.art);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', (event) => {
      event.stopPropagation();
      onPick();
    });
  }

  redraw(options: { state: SkillState; selected: boolean; color: number; time: number }) {
    const core = this.node.id === 'core';
    const radius = core ? 22 : 14;
    const branch = this.node.kind === 'branch';
    const pulse = options.state === 'ready' ? 2 + Math.sin(options.time * 3) * 1.5 : 0;
    const art = this.art;
    art.clear();

    if (options.selected || options.state === 'ready') {
      art.circle(0, 0, radius + 7 + pulse);
      art.stroke({
        width: 2,
        color: branch ? options.color : theme.gold,
        alpha: options.selected ? 1 : 0.7,
      });
    }

    art.circle(0, 0, radius);
    art.fill(fillFor(options.state, branch, options.color));
    art.stroke({
      width: options.state === 'learned' ? 2.5 : 1.5,
      color: strokeFor(options.state, branch, options.color),
      alpha: options.state === 'locked' && branch ? 0.55 : 1,
    });
    this.hitArea = new Circle(0, 0, radius + 8);
  }
}

function fillFor(state: SkillState, branch: boolean, color: number): number {
  if (state === 'learned') return branch ? color : 0xe4d3ae;
  if (state === 'ready') return branch ? 0x2c241c : 0x3a3228;
  return branch ? 0x171412 : 0x241f1a;
}

function strokeFor(state: SkillState, branch: boolean, color: number): number {
  if (branch) return color;
  if (state === 'locked') return 0x6a5c40;
  return theme.gold;
}
