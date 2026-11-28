import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import { getBuilding, type BuildingDef } from '../data/buildings';
import { getMission } from '../data/campaignMap';
import { getFaction } from '../data/factions';
import { loadLevel } from '../data/levelStore';
import type { LevelDef } from '../data/types';
import {
  buildBoard,
  CELL_PX,
  cellKey,
  footprintCells,
  footprintOrigin,
  PATH_WIDTH,
  type Board,
} from '../game/board';
import { Match } from '../game/match';
import { paintBoard } from '../game/paintBoard';
import { syncPropLayer } from '../game/propLayer';
import { ViewCamera } from '../game/viewCamera';
import { text } from '../i18n/pl';
import { BuildPanel } from '../ui/BuildPanel';
import { drawBuildingIcon } from '../ui/buildingIcon';
import { drawCastle } from '../ui/castle';
import { MenuButton } from '../ui/MenuButton';

const hudTop = 118;

export class GameScene implements Scene {
  readonly root = new Container();

  private readonly level: LevelDef;
  private readonly match: Match;
  private readonly board: Board;
  private readonly world = new Container();
  private readonly map = new Graphics();
  private readonly props = new Container();
  private readonly preview = new Graphics();
  private readonly buildings = new Container();
  private readonly castle = new Container();
  private readonly viewportMask = new Graphics();
  private readonly hud = new Graphics();
  private readonly ghost = new Container();
  private readonly ghostArt = new Graphics();
  private readonly entrance = new Text({
    text: text.entrance,
    style: { fontFamily: font.body, fontSize: 13, fill: theme.ink, fontWeight: '600' },
  });
  private readonly levelName = new Text({
    text: '',
    style: { fontFamily: font.display, fontSize: 20, fill: theme.parchment },
  });
  private readonly goldText = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: theme.gold, fontWeight: '600' },
  });
  private readonly foodText = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: 0xc6d47a, fontWeight: '600' },
  });
  private readonly stoneText = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: 0xb7b1a6, fontWeight: '600' },
  });
  private readonly livesText = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: theme.parchment, fontWeight: '600' },
  });
  private readonly waveText = new Text({
    text: '',
    style: { fontFamily: font.body, fontSize: 16, fill: theme.parchment, fontWeight: '600' },
  });
  private readonly hint = new Text({
    text: text.buildHint,
    style: {
      fontFamily: font.body,
      fontSize: 14,
      fill: theme.ink,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 640,
    },
  });
  private readonly menuButton: MenuButton;
  private readonly waveButton: MenuButton;
  private readonly zoomOut: MenuButton;
  private readonly zoomIn: MenuButton;
  private readonly zoomLabel = new Text({
    text: '100%',
    style: { fontFamily: font.body, fontSize: 14, fill: theme.ink, fontWeight: '600' },
  });
  private readonly panel: BuildPanel;
  private readonly camera = new ViewCamera();
  private cameraReady = false;
  private dragDef: BuildingDef | null = null;
  private selectedUid: number | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private pan: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
  private suppressTap = false;
  private view = { left: 8, top: hudTop, right: 800, bottom: 700, width: 1280, height: 800 };
  private armed = true;

  private readonly onDomDown = (event: PointerEvent) => {
    if (this.dragDef || !this.canvas) return;
    const point = this.canvasPoint(event);
    if (!this.inMapView(point.x, point.y)) return;
    this.pan = { x: point.x, y: point.y, cx: this.camera.x, cy: this.camera.y, moved: false };
  };

  private readonly onDomMove = (event: PointerEvent) => {
    if (!this.canvas) return;
    const point = this.canvasPoint(event);
    if (this.dragDef) {
      this.hoverAt(point.x, point.y);
      return;
    }
    if (!this.pan) return;
    const dx = point.x - this.pan.x;
    const dy = point.y - this.pan.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) this.pan.moved = true;
    if (!this.pan.moved) return;
    this.camera.x = this.pan.cx + dx;
    this.camera.y = this.pan.cy + dy;
    this.applyCamera();
  };

  private readonly onDomUp = (event: PointerEvent) => {
    if (!this.canvas) return;
    const point = this.canvasPoint(event);
    if (this.dragDef) {
      this.finishDrag(point.x, point.y);
      return;
    }
    if (this.pan?.moved) this.suppressTap = true;
    this.pan = null;
  };

  constructor(private readonly ctx: AppContext) {
    this.level = loadLevel('level-1');
    this.match = new Match(this.level);
    this.board = buildBoard(this.level);
    this.levelName.text = this.level.name;
    this.menuButton = new MenuButton(text.map, 'normal', () => this.leave(), 112, 40);
    this.waveButton = new MenuButton(text.collectWave, 'primary', () => this.collectWave(), 150, 36);
    this.zoomOut = new MenuButton('−', 'normal', () => this.zoomBy(1 / 1.08), 40, 36);
    this.zoomIn = new MenuButton('+', 'normal', () => this.zoomBy(1.08), 40, 36);
    this.panel = new BuildPanel(
      (def, globalX, globalY) => this.startDrag(def, globalX, globalY),
      () => this.removeSelected(),
    );
    const mission = getMission(ctx.campaign.missionId);
    if (mission) this.levelName.text = mission.name;

    this.entrance.anchor.set(0.5, 1);
    this.levelName.anchor.set(0, 0.5);
    this.goldText.anchor.set(0, 0.5);
    this.foodText.anchor.set(0, 0.5);
    this.stoneText.anchor.set(0, 0.5);
    this.livesText.anchor.set(0.5);
    this.waveText.anchor.set(0.5);
    this.hint.anchor.set(0.5, 1);
    this.zoomLabel.anchor.set(0, 0.5);
    this.ghost.addChild(this.ghostArt);
    this.ghost.eventMode = 'none';
    this.ghost.visible = false;
    this.preview.eventMode = 'none';
    this.map.eventMode = 'none';
    this.props.eventMode = 'none';
    this.hud.eventMode = 'none';
    this.viewportMask.eventMode = 'none';
    this.world.eventMode = 'static';
    this.world.cursor = 'grab';
    this.root.eventMode = 'static';

    this.drawMap();
    this.drawCastle();
    this.entrance.position.set(this.board.start.c * CELL_PX, this.board.start.r * CELL_PX - PATH_WIDTH * CELL_PX * 0.35);

    syncPropLayer(this.props, this.level);
    this.world.addChild(this.map, this.props, this.preview, this.castle, this.buildings, this.entrance, this.ghost);
    this.world.mask = this.viewportMask;
    this.root.addChild(
      this.world,
      this.viewportMask,
      this.panel,
      this.hud,
      this.levelName,
      this.goldText,
      this.foodText,
      this.stoneText,
      this.livesText,
      this.waveText,
      this.hint,
      this.menuButton,
      this.waveButton,
      this.zoomOut,
      this.zoomIn,
      this.zoomLabel,
    );
  }

  enter() {
    this.canvas = document.querySelector('canvas');
    this.canvas?.addEventListener('pointerdown', this.onDomDown);
    this.canvas?.addEventListener('pointermove', this.onDomMove);
    this.canvas?.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('pointerup', this.onDomUp);
  }

  exit() {
    this.canvas?.removeEventListener('pointerdown', this.onDomDown);
    this.canvas?.removeEventListener('pointermove', this.onDomMove);
    this.canvas?.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointerup', this.onDomUp);
    this.canvas = null;
  }

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') {
      if (this.dragDef) {
        this.cancelDrag();
        return;
      }
      this.leave();
      return;
    }
    const step = CELL_PX * 3;
    if (key === 'ArrowLeft') this.nudge(step, 0);
    if (key === 'ArrowRight') this.nudge(-step, 0);
    if (key === 'ArrowUp') this.nudge(0, step);
    if (key === 'ArrowDown') this.nudge(0, -step);
  }

  resize(width: number, height: number) {
    const railW = width >= 1280 ? 292 : width >= 900 ? 250 : 214;
    const railX = width - 16 - railW;
    this.view = {
      left: 8,
      top: hudTop,
      right: railX - 8,
      bottom: height - 28,
      width,
      height,
    };
    this.root.hitArea = new Rectangle(0, 0, width, height);
    this.viewportMask.clear();
    this.viewportMask.rect(0, hudTop - 4, railX, height - hudTop + 4);
    this.viewportMask.fill(0xffffff);
    this.world.hitArea = new Rectangle(0, 0, this.board.cols * CELL_PX, this.board.rows * CELL_PX);
    if (!this.cameraReady) {
      this.centerCamera();
      this.cameraReady = true;
    }
    this.applyCamera();
    this.drawHud(width);
    this.panel.layout(railX, hudTop, railW, Math.max(120, height - hudTop - 12));
    this.hint.style.wordWrapWidth = Math.max(180, railX - 32);
    this.hint.position.set(railX / 2, height - 12);
    this.zoomOut.position.set(this.view.left + 8, this.view.top + 8);
    this.zoomIn.position.set(this.view.left + 54, this.view.top + 8);
    this.zoomLabel.position.set(this.view.left + 102, this.view.top + 26);
    this.zoomLabel.text = `${Math.round(this.camera.zoom * 100)}%`;
    this.sync();
  }

  private drawMap() {
    paintBoard(this.map, this.board, this.level);
  }

  private drawCastle() {
    const faction = this.ctx.campaign.faction ?? 'dwarf';
    const pixel = this.board.castle.size * CELL_PX;
    const art = new Graphics();
    drawCastle(art, faction, pixel);
    art.eventMode = 'none';
    this.castle.addChild(art);
    this.castle.pivot.set(pixel / 2, pixel / 2);
    this.castle.position.set(
      (this.board.castle.c + this.board.castle.size / 2) * CELL_PX,
      (this.board.castle.r + this.board.castle.size / 2) * CELL_PX,
    );
    this.castle.rotation = rotationFor(this.board.castle.facing);
    this.castle.eventMode = 'none';
  }

  private drawHud(width: number) {
    this.hud.clear();
    this.hud.rect(0, 0, width, hudTop - 8);
    this.hud.fill({ color: theme.hud, alpha: 0.94 });
    this.hud.moveTo(0, hudTop - 8);
    this.hud.lineTo(width, hudTop - 8);
    const faction = getFaction(this.ctx.campaign.faction);
    this.hud.stroke({ width: 1, color: faction?.color ?? theme.gold, alpha: 0.45 });

    this.levelName.style.fontSize = width < 900 ? 16 : 20;
    this.levelName.position.set(22, 28);
    this.menuButton.position.set(width - this.menuButton.boxWidth - 16, 12);
    const left = 22 + this.levelName.width + 24;
    const right = this.menuButton.x - 16;
    const mid = (left + right) / 2;
    this.livesText.position.set(mid - 70, 28);
    this.waveText.position.set(mid + 70, 28);
    this.goldText.position.set(22, 78);
    this.waveButton.position.set(width - this.waveButton.boxWidth - 16, 64);
  }

  private sync() {
    const used = this.match.foodUsed();
    const cap = this.match.foodCap();
    this.goldText.text = `${text.gold}  ${this.match.gold}`;
    this.foodText.text = `${text.food}  ${used}/${cap}`;
    this.foodText.style.fill = used > cap ? 0xd4844a : 0xc6d47a;
    this.stoneText.text = `${text.stone}  ${this.match.stone}`;
    this.foodText.position.set(22 + this.goldText.width + 22, 78);
    this.stoneText.position.set(this.foodText.x + this.foodText.width + 22, 78);
    this.livesText.text = `${text.lives}  ${this.match.lives}`;
    const total = this.level.waves.length;
    const shown = Math.min(this.match.waveIndex + 1, total);
    this.waveText.text =
      this.match.waveIndex >= total ? `Fale  ${total}/${total}` : `${text.wave}  ${shown}/${total}`;
    this.waveButton.setLabel(this.match.waveIndex >= total ? text.income : text.collectWave);
    this.redrawBuildings();
    const selected = this.match.placed.find((placed) => placed.uid === this.selectedUid);
    this.panel.showSelection(selected ? (getBuilding(selected.buildingId) ?? null) : null);
  }

  private redrawBuildings() {
    for (const child of this.buildings.removeChildren()) child.destroy({ children: true });
    for (const placed of this.match.placed) {
      const def = getBuilding(placed.buildingId);
      if (!def) continue;
      const view = new Container();
      const icon = new Graphics();
      drawBuildingIcon(icon, def, def.size * CELL_PX * 0.78);
      icon.eventMode = 'none';
      view.addChild(icon);
      const span = def.size * CELL_PX;
      if (placed.uid === this.selectedUid) {
        const ring = new Graphics();
        ring.rect(-span / 2, -span / 2, span, span);
        ring.stroke({ width: 2, color: theme.gold });
        ring.eventMode = 'none';
        view.addChild(ring);
      }
      view.position.set((placed.c + def.size / 2) * CELL_PX, (placed.r + def.size / 2) * CELL_PX);
      view.eventMode = 'static';
      view.cursor = 'pointer';
      view.hitArea = new Rectangle(-span / 2, -span / 2, span, span);
      view.on('pointerdown', (event) => event.stopPropagation());
      view.on('pointertap', (event) => {
        event.stopPropagation();
        if (this.dragDef || this.suppressTap) return;
        this.selectedUid = placed.uid;
        queueMicrotask(() => this.sync());
      });
      this.buildings.addChild(view);
    }
  }

  private startDrag(def: BuildingDef, globalX: number, globalY: number) {
    this.pan = null;
    this.dragDef = def;
    this.ghost.visible = true;
    drawBuildingIcon(this.ghostArt, def, def.size * CELL_PX * 0.78);
    this.hoverAt(globalX, globalY);
  }

  private hoverAt(canvasX: number, canvasY: number) {
    if (!this.dragDef) return;
    const local = this.world.toLocal({ x: canvasX, y: canvasY });
    if (!this.inMapView(canvasX, canvasY)) {
      this.preview.clear();
      this.ghost.position.set(local.x, local.y);
      this.hint.text = text.buildHint;
      return;
    }
    const cell = this.cellAt(local.x, local.y);
    if (!cell) {
      this.preview.clear();
      this.ghost.position.set(local.x, local.y);
      return;
    }
    const origin = footprintOrigin(cell, this.dragDef.size);
    this.ghost.position.set((origin.c + this.dragDef.size / 2) * CELL_PX, (origin.r + this.dragDef.size / 2) * CELL_PX);
    this.paintPreview(origin, this.dragDef);
  }

  private paintPreview(origin: { c: number; r: number }, def: BuildingDef) {
    const art = this.preview;
    art.clear();
    const reason = this.footprintReason(origin, def);
    const color = reason ? 0xc45a4a : 0x8fbf8a;
    const span = def.size * CELL_PX;
    art.rect(origin.c * CELL_PX, origin.r * CELL_PX, span, span);
    art.fill({ color, alpha: 0.28 });
    if (def.range > 0) {
      const radius = def.range * PATH_WIDTH * CELL_PX;
      art.circle((origin.c + def.size / 2) * CELL_PX, (origin.r + def.size / 2) * CELL_PX, radius);
      art.stroke({ width: 2, color, alpha: 0.8 });
    }
    this.hint.text = reason || `${def.name}  ${def.size}×${def.size}`;
  }

  private finishDrag(canvasX: number, canvasY: number) {
    const def = this.dragDef;
    this.cancelDrag();
    if (!def || !this.inMapView(canvasX, canvasY)) {
      this.hint.text = text.buildHint;
      return;
    }
    const local = this.world.toLocal({ x: canvasX, y: canvasY });
    const cell = this.cellAt(local.x, local.y);
    if (!cell) {
      this.hint.text = text.buildHint;
      return;
    }
    const origin = footprintOrigin(cell, def.size);
    const blocked = new Set<string>([
      ...this.board.path,
      ...this.board.castleCells,
      ...this.board.treeCells,
      ...this.board.propCells,
    ]);
    const reason = this.match.place(def, origin.c, origin.r, blocked, this.board.cols, this.board.rows);
    if (!reason) {
      this.selectedUid = this.match.placed[this.match.placed.length - 1]?.uid ?? null;
      this.hint.text = `Postawiono: ${def.name}`;
    } else {
      this.hint.text = reason;
    }
    this.sync();
  }

  private footprintReason(origin: { c: number; r: number }, def: BuildingDef): string {
    for (const cell of footprintCells(origin, def.size)) {
      if (cell.c < 0 || cell.r < 0 || cell.c >= this.board.cols || cell.r >= this.board.rows) return 'Poza mapą';
      const key = cellKey(cell.c, cell.r);
      if (this.board.castleCells.has(key)) return 'Tu stoi zamek';
      if (this.board.treeCells.has(key)) return 'Tu rośnie drzewo';
      if (this.board.propCells.has(key)) return 'Tu stoi obiekt';
      if (this.board.path.has(key)) return 'Tu biegnie droga';
    }
    if (!this.match.fits(origin.c, origin.r, def.size)) return 'Tu już coś stoi';
    return this.match.blockReason(def);
  }

  private cancelDrag() {
    this.dragDef = null;
    this.ghost.visible = false;
    this.preview.clear();
  }

  private cellAt(localX: number, localY: number): { c: number; r: number } | null {
    const column = Math.floor(localX / CELL_PX);
    const row = Math.floor(localY / CELL_PX);
    if (column < -4 || row < -4 || column >= this.board.cols + 4 || row >= this.board.rows + 4) return null;
    return { c: column, r: row };
  }

  private removeSelected() {
    if (this.selectedUid === null) return;
    this.match.remove(this.selectedUid);
    this.selectedUid = null;
    this.hint.text = 'Budynek zdjęty. Zwrot to połowa złota i kamienia.';
    this.ctx.audio.click();
    this.sync();
  }

  private collectWave() {
    this.hint.text = this.match.collectWave(this.level);
    this.ctx.audio.click();
    this.sync();
  }

  private centerCamera() {
    const castleRight = (this.board.castle.c + this.board.castle.size) * CELL_PX;
    const castleMidY = (this.board.castle.r + this.board.castle.size / 2) * CELL_PX;
    this.camera.x = this.view.right - 36 - castleRight;
    this.camera.y = (this.view.top + this.view.bottom) / 2 - castleMidY;
  }

  private nudge(x: number, y: number) {
    this.camera.x += x;
    this.camera.y += y;
    this.applyCamera();
  }

  private applyCamera() {
    this.camera.apply(
      this.world,
      this.board.cols * CELL_PX,
      this.board.rows * CELL_PX,
      this.view,
    );
    this.zoomLabel.text = `${Math.round(this.camera.zoom * 100)}%`;
  }

  private zoomBy(factor: number, screenX?: number, screenY?: number) {
    const x = screenX ?? (this.view.left + this.view.right) / 2;
    const y = screenY ?? (this.view.top + this.view.bottom) / 2;
    this.camera.zoomAt(this.world, x, y, this.camera.zoom * factor);
    this.applyCamera();
  }

  private readonly onWheel = (event: WheelEvent) => {
    if (!this.canvas) return;
    const point = this.canvasPoint(event);
    if (!this.inMapView(point.x, point.y)) return;
    event.preventDefault();
    this.zoomBy(event.deltaY < 0 ? 1.08 : 1 / 1.08, point.x, point.y);
  };

  private inMapView(x: number, y: number): boolean {
    return x >= this.view.left && x <= this.view.right && y >= this.view.top && y <= this.view.bottom;
  }

  private canvasPoint(event: MouseEvent): { x: number; y: number } {
    const rect = this.canvas?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private leave() {
    if (!this.armed) return;
    this.armed = false;
    this.cancelDrag();
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('campaign'));
  }
}

function rotationFor(facing: Board['castle']['facing']): number {
  if (facing === 'right') return Math.PI;
  if (facing === 'down') return Math.PI / 2;
  if (facing === 'up') return -Math.PI / 2;
  return 0;
}
