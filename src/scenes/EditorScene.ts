import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import { levels } from '../data/levels';
import { loadLevel, resetLevel, saveLevel } from '../data/levelStore';
import { loadProps, readImageFile, saveProps, type PropDef } from '../data/propStore';
import type { Cell, LevelDef } from '../data/types';
import { buildBoard, CELL_PX, coarseCell, type Board } from '../game/board';
import { paintBoard } from '../game/paintBoard';
import { syncPropLayer } from '../game/propLayer';
import { ViewCamera } from '../game/viewCamera';
import { text } from '../i18n/pl';
import { drawCastle } from '../ui/castle';
import { closeEditorPanel, openEditorPanel } from '../ui/editorPanel';
import { MenuButton } from '../ui/MenuButton';
import { WaveEditor } from '../ui/WaveEditor';

type Tool = 'road' | 'tree' | 'castle' | 'prop';

const toolLabel: Record<Tool, string> = {
  road: 'Droga: klik obok końca wydłuża, klik końca skraca',
  tree: 'Drzewo: klik stawia albo zabiera',
  castle: 'Zamek: klik przenosi bramę',
  prop: 'Obiekt: klik stawia wybrany obrazek, drugi klik zabiera',
};

export class EditorScene implements Scene {
  readonly root = new Container();

  private level: LevelDef | null = null;
  private board: Board | null = null;
  private tool: Tool = 'road';
  private catalog: PropDef[] = loadProps();
  private selectedProp = 0;
  private readonly camera = new ViewCamera();
  private readonly world = new Container();
  private readonly map = new Graphics();
  private readonly props = new Container();
  private readonly castle = new Container();
  private readonly mask = new Graphics();
  private readonly backdrop = new Graphics();
  private readonly hud = new Graphics();
  private readonly title = new Text({
    text: text.editor,
    style: { fontFamily: font.display, fontSize: 28, fill: theme.parchment },
  });
  private readonly status = new Text({
    text: toolLabel.road,
    style: { fontFamily: font.body, fontSize: 14, fill: theme.muted, wordWrap: true, wordWrapWidth: 420 },
  });
  private readonly back: MenuButton;
  private readonly roadButton: MenuButton;
  private readonly treeButton: MenuButton;
  private readonly castleButton: MenuButton;
  private readonly propButton: MenuButton;
  private readonly uploadButton: MenuButton;
  private readonly cycleButton: MenuButton;
  private readonly undoButton: MenuButton;
  private readonly resetButton: MenuButton;
  private readonly zoomOut: MenuButton;
  private readonly zoomIn: MenuButton;
  private readonly levelButtons: MenuButton[];
  private readonly waves: WaveEditor;
  private canvas: HTMLCanvasElement | null = null;
  private pan: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
  private view = { left: 150, top: 72, right: 900, bottom: 760 };
  private armed = true;

  private readonly onDomDown = (event: PointerEvent) => {
    if (!this.canvas || !this.level) return;
    const point = this.point(event);
    if (!this.inMap(point.x, point.y)) return;
    this.pan = { x: point.x, y: point.y, cx: this.camera.x, cy: this.camera.y, moved: false };
  };

  private readonly onDomMove = (event: PointerEvent) => {
    if (!this.pan || !this.canvas) return;
    const point = this.point(event);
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
    const started = this.pan !== null;
    const moved = this.pan?.moved ?? false;
    this.pan = null;
    if (!started || moved || !this.level || !this.board) return;
    const point = this.point(event);
    if (!this.inMap(point.x, point.y)) return;
    const local = this.world.toLocal(point);
    const cell = coarseCell(local.x, local.y, this.level.cols, this.level.rows);
    if (!cell) return;
    this.applyTool(cell);
  };

  private readonly onWheel = (event: WheelEvent) => {
    if (!this.canvas || !this.level) return;
    const point = this.point(event);
    if (!this.inMap(point.x, point.y)) return;
    event.preventDefault();
    this.camera.zoomAt(this.world, point.x, point.y, this.camera.zoom * (event.deltaY < 0 ? 1.08 : 1 / 1.08));
    this.applyCamera();
  };

  constructor(private readonly ctx: AppContext) {
    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.roadButton = new MenuButton('Droga', 'primary', () => this.setTool('road'), 124, 40);
    this.treeButton = new MenuButton('Drzewo', 'normal', () => this.setTool('tree'), 124, 40);
    this.castleButton = new MenuButton('Zamek', 'normal', () => this.setTool('castle'), 124, 40);
    this.propButton = new MenuButton('Obiekt', 'normal', () => this.setTool('prop'), 124, 40);
    this.uploadButton = new MenuButton('Wgraj', 'normal', () => this.uploadProp(), 124, 40);
    this.cycleButton = new MenuButton('Inny', 'normal', () => this.cycleProp(), 124, 40);
    this.undoButton = new MenuButton('Cofnij drogę', 'normal', () => this.undoRoad(), 124, 40);
    this.resetButton = new MenuButton('Oryginał', 'danger', () => this.reset(), 124, 40);
    this.zoomOut = new MenuButton('−', 'normal', () => this.zoomBy(1 / 1.08), 40, 36);
    this.zoomIn = new MenuButton('+', 'normal', () => this.zoomBy(1.08), 40, 36);
    this.levelButtons = levels.map(
      (level) => new MenuButton(level.name, 'primary', () => this.openLevel(level.id), 280, 52),
    );
    this.waves = new WaveEditor((next) => {
      if (!this.level) return;
      this.level.waves = next;
      saveLevel(this.level);
    });
    this.title.anchor.set(0, 0.5);
    this.map.eventMode = 'none';
    this.castle.eventMode = 'none';
    this.mask.eventMode = 'none';
    this.backdrop.eventMode = 'none';
    this.hud.eventMode = 'none';
    this.world.eventMode = 'static';
    this.world.cursor = 'grab';
    this.props.eventMode = 'none';
    this.world.addChild(this.map, this.props, this.castle);
    this.world.mask = this.mask;
    this.root.addChild(
      this.backdrop,
      this.world,
      this.mask,
      this.hud,
      this.title,
      this.status,
      this.back,
      this.roadButton,
      this.treeButton,
      this.castleButton,
      this.propButton,
      this.uploadButton,
      this.cycleButton,
      this.undoButton,
      this.resetButton,
      this.zoomOut,
      this.zoomIn,
      this.waves,
      ...this.levelButtons,
    );
  }

  enter() {
    this.canvas = document.querySelector('canvas');
    this.canvas?.addEventListener('pointerdown', this.onDomDown);
    this.canvas?.addEventListener('pointermove', this.onDomMove);
    window.addEventListener('pointerup', this.onDomUp);
    this.canvas?.addEventListener('wheel', this.onWheel, { passive: false });
    this.armed = true;
  }

  exit() {
    this.canvas?.removeEventListener('pointerdown', this.onDomDown);
    this.canvas?.removeEventListener('pointermove', this.onDomMove);
    window.removeEventListener('pointerup', this.onDomUp);
    this.canvas?.removeEventListener('wheel', this.onWheel);
    this.canvas = null;
    closeEditorPanel();
  }

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') this.leave();
    if (!this.level) return;
    const step = CELL_PX * 4;
    if (key === 'ArrowLeft') this.nudge(step, 0);
    if (key === 'ArrowRight') this.nudge(-step, 0);
    if (key === 'ArrowUp') this.nudge(0, step);
    if (key === 'ArrowDown') this.nudge(0, -step);
  }

  resize(width: number, height: number) {
    this.root.hitArea = new Rectangle(0, 0, width, height);
    this.backdrop.clear();
    this.backdrop.rect(0, 0, width, height);
    this.backdrop.fill(theme.hud);
    this.hud.clear();
    this.hud.rect(0, 0, width, 64);
    this.hud.fill({ color: theme.hud, alpha: 0.96 });
    this.back.position.set(16, 12);
    this.title.position.set(140, 32);

    const editing = this.level !== null;
    for (const button of this.levelButtons) button.visible = !editing;
    this.roadButton.visible = editing;
    this.treeButton.visible = editing;
    this.castleButton.visible = editing;
    this.propButton.visible = editing;
    this.uploadButton.visible = editing;
    this.cycleButton.visible = editing;
    this.undoButton.visible = editing;
    this.resetButton.visible = editing;
    this.zoomOut.visible = editing;
    this.zoomIn.visible = editing;
    this.waves.visible = editing;
    this.status.visible = editing;
    this.world.visible = editing;

    if (!editing) {
      this.title.text = text.editorMap;
      const buttonWidth = Math.min(280, width - 48);
      this.levelButtons.forEach((button, index) => {
        button.setWidth(buttonWidth);
        button.position.set((width - buttonWidth) / 2, 140 + index * 66);
      });
      return;
    }

    this.title.text = this.level?.name ?? text.editor;
    const left = 156;
    const right = width - 336;
    this.view = { left, top: 76, right: Math.max(left + 80, right), bottom: height - 56 };
    this.roadButton.position.set(16, 84);
    this.treeButton.position.set(16, 132);
    this.castleButton.position.set(16, 180);
    this.propButton.position.set(16, 228);
    this.uploadButton.position.set(16, 276);
    this.cycleButton.position.set(16, 324);
    this.undoButton.position.set(16, 380);
    this.resetButton.position.set(16, 428);
    this.zoomOut.position.set(left + 8, 80);
    this.zoomIn.position.set(left + 54, 80);
    this.status.position.set(left, height - 40);
    this.waves.layout(width - 320, 76, 304, height - 92);
    this.mask.clear();
    this.mask.rect(this.view.left, this.view.top, this.view.right - this.view.left, this.view.bottom - this.view.top);
    this.mask.fill(0xffffff);
    if (this.board) {
      this.world.hitArea = new Rectangle(0, 0, this.board.cols * CELL_PX, this.board.rows * CELL_PX);
      this.applyCamera();
    }
  }

  private openLevel(id: string) {
    this.level = loadLevel(id);
    this.camera.zoom = 1;
    this.refreshMap(true);
    this.waves.setWaves(this.level.waves);
    this.resize(this.root.hitArea instanceof Rectangle ? this.root.hitArea.width : 1280, this.root.hitArea instanceof Rectangle ? this.root.hitArea.height : 800);
  }

  private setTool(tool: Tool) {
    this.tool = tool;
    if (tool === 'prop') {
      const def = this.catalog[this.selectedProp];
      this.status.text = def
        ? `Obiekt „${def.name}” (wys. ${def.height}): klik stawia, drugi klik zabiera`
        : 'Najpierw wgraj obrazek';
    } else {
      this.status.text = toolLabel[tool];
    }
    this.ctx.audio.click();
  }

  private applyTool(cell: Cell) {
    if (!this.level) return;
    if (this.tool === 'road') this.editRoad(cell);
    if (this.tool === 'tree') this.editTree(cell);
    if (this.tool === 'castle') {
      this.level.castle = { ...cell };
      this.clearOccupant(cell);
    }
    if (this.tool === 'prop') this.editProp(cell);
    this.commit();
  }

  private editRoad(cell: Cell) {
    if (!this.level) return;
    const path = this.level.path;
    const last = path[path.length - 1];
    if (last.c === cell.c && last.r === cell.r) {
      if (path.length > 2) path.pop();
      return;
    }
    const index = path.findIndex((item) => item.c === cell.c && item.r === cell.r);
    if (index >= 1) {
      path.splice(index + 1);
      return;
    }
    if (index === 0) return;
    if (Math.abs(last.c - cell.c) + Math.abs(last.r - cell.r) !== 1) return;
    this.clearOccupant(cell);
    path.push({ ...cell });
  }

  private editTree(cell: Cell) {
    if (!this.level) return;
    if (this.level.path.some((item) => item.c === cell.c && item.r === cell.r)) return;
    const trees = this.level.trees ?? [];
    const index = trees.findIndex((tree) => tree.c === cell.c && tree.r === cell.r);
    if (index >= 0) trees.splice(index, 1);
    else trees.push({ ...cell });
    this.level.trees = trees;
    this.level.props = (this.level.props ?? []).filter((prop) => prop.c !== cell.c || prop.r !== cell.r);
    if (this.level.castle && this.level.castle.c === cell.c && this.level.castle.r === cell.r) {
      this.level.castle = { ...this.level.path[this.level.path.length - 1] };
    }
  }

  private clearOccupant(cell: Cell) {
    if (!this.level) return;
    this.level.trees = (this.level.trees ?? []).filter((tree) => tree.c !== cell.c || tree.r !== cell.r);
    this.level.props = (this.level.props ?? []).filter((prop) => prop.c !== cell.c || prop.r !== cell.r);
  }

  private editProp(cell: Cell) {
    if (!this.level) return;
    const def = this.catalog[this.selectedProp];
    if (!def) {
      this.status.text = 'Najpierw wgraj obrazek.';
      return;
    }
    if (this.level.path.some((item) => item.c === cell.c && item.r === cell.r)) return;
    const props = this.level.props ?? [];
    const index = props.findIndex((prop) => prop.c === cell.c && prop.r === cell.r);
    if (index >= 0) props.splice(index, 1);
    else {
      this.level.trees = (this.level.trees ?? []).filter((tree) => tree.c !== cell.c || tree.r !== cell.r);
      props.push({ propId: def.id, c: cell.c, r: cell.r });
    }
    this.level.props = props;
  }

  private cycleProp() {
    if (this.catalog.length === 0) {
      this.status.text = 'Najpierw wgraj obrazek.';
      return;
    }
    this.selectedProp = (this.selectedProp + 1) % this.catalog.length;
    this.setTool('prop');
  }

  private uploadProp() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      void readImageFile(file).then((image) => {
        if (!image) {
          this.status.text = 'Obrazek jest za duży (maks. 350 KB).';
          return;
        }
        this.askPropDetails(image);
      });
    };
    input.click();
  }

  private askPropDetails(image: string) {
    let name = 'Drzewo';
    let height = 1.4;
    openEditorPanel((root) => {
      const title = document.createElement('strong');
      title.textContent = 'Nowy obiekt na mapie';
      const nameLabel = document.createElement('label');
      nameLabel.textContent = 'Nazwa';
      const nameInput = document.createElement('input');
      nameInput.value = name;
      nameInput.oninput = () => {
        name = nameInput.value;
      };
      const heightLabel = document.createElement('label');
      heightLabel.textContent = 'Wysokość';
      const heightInput = document.createElement('input');
      heightInput.type = 'number';
      heightInput.min = '0.4';
      heightInput.max = '4';
      heightInput.step = '0.1';
      heightInput.value = String(height);
      heightInput.oninput = () => {
        const next = Number(heightInput.value);
        if (Number.isFinite(next)) height = Math.min(4, Math.max(0.4, next));
      };
      const save = document.createElement('button');
      save.type = 'button';
      save.textContent = 'Dodaj na listę';
      save.onclick = () => {
        const prop: PropDef = {
          id: `prop-${Date.now().toString(36)}`,
          name: name.trim() || 'Obiekt',
          height,
          image,
        };
        this.catalog.push(prop);
        saveProps(this.catalog);
        this.selectedProp = this.catalog.length - 1;
        closeEditorPanel();
        this.setTool('prop');
      };
      root.append(title, nameLabel, nameInput, heightLabel, heightInput, save);
    });
  }

  private undoRoad() {
    if (!this.level || this.level.path.length <= 2) return;
    this.level.path.pop();
    this.ctx.audio.click();
    this.commit();
  }

  private reset() {
    if (!this.level) return;
    this.level = resetLevel(this.level.id);
    this.waves.setWaves(this.level.waves);
    this.ctx.audio.click();
    this.refreshMap(false);
  }

  private commit() {
    if (!this.level) return;
    saveLevel(this.level);
    this.refreshMap(false);
  }

  private refreshMap(recenter: boolean) {
    if (!this.level) return;
    this.board = buildBoard(this.level);
    paintBoard(this.map, this.board, this.level);
    syncPropLayer(this.props, this.level);
    for (const child of this.castle.removeChildren()) child.destroy({ children: true });
    const pixel = this.board.castle.size * CELL_PX;
    const art = new Graphics();
    drawCastle(art, 'dwarf', pixel);
    art.eventMode = 'none';
    this.castle.addChild(art);
    this.castle.pivot.set(pixel / 2, pixel / 2);
    this.castle.position.set(
      (this.board.castle.c + this.board.castle.size / 2) * CELL_PX,
      (this.board.castle.r + this.board.castle.size / 2) * CELL_PX,
    );
    this.castle.rotation =
      this.board.castle.facing === 'right'
        ? Math.PI
        : this.board.castle.facing === 'down'
          ? Math.PI / 2
          : this.board.castle.facing === 'up'
            ? -Math.PI / 2
            : 0;
    this.world.hitArea = new Rectangle(0, 0, this.board.cols * CELL_PX, this.board.rows * CELL_PX);
    if (recenter) {
      const focusX = (this.board.castle.c + this.board.castle.size / 2) * CELL_PX;
      const focusY = (this.board.castle.r + this.board.castle.size / 2) * CELL_PX;
      this.camera.x = (this.view.left + this.view.right) / 2 - focusX;
      this.camera.y = (this.view.top + this.view.bottom) / 2 - focusY;
    }
    this.applyCamera();
  }

  private applyCamera() {
    if (!this.board) return;
    this.camera.apply(this.world, this.board.cols * CELL_PX, this.board.rows * CELL_PX, this.view);
  }

  private nudge(x: number, y: number) {
    this.camera.x += x;
    this.camera.y += y;
    this.applyCamera();
  }

  private zoomBy(factor: number) {
    const x = (this.view.left + this.view.right) / 2;
    const y = (this.view.top + this.view.bottom) / 2;
    this.camera.zoomAt(this.world, x, y, this.camera.zoom * factor);
    this.applyCamera();
  }

  private inMap(x: number, y: number): boolean {
    return x >= this.view.left && x <= this.view.right && y >= this.view.top && y <= this.view.bottom;
  }

  private point(event: MouseEvent): { x: number; y: number } {
    const rect = this.canvas?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private leave() {
    if (!this.armed) return;
    if (this.level) {
      this.level = null;
      this.board = null;
      this.ctx.audio.click();
      const width = this.root.hitArea instanceof Rectangle ? this.root.hitArea.width : 1280;
      const height = this.root.hitArea instanceof Rectangle ? this.root.hitArea.height : 800;
      this.resize(width, height);
      return;
    }
    this.armed = false;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('editor'));
  }
}
