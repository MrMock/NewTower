import { Circle, Container, Graphics, Rectangle, Text } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import { factions, getFaction, type FactionId } from '../data/factions';
import type { SkillLibrary } from '../data/skillStore';
import { loadSkills, resetSkills, saveSkills } from '../data/skillStore';
import type { SkillNodeDef } from '../data/skills';
import { text } from '../i18n/pl';
import { closeEditorPanel, openEditorPanel } from '../ui/editorPanel';
import { MenuButton } from '../ui/MenuButton';

type Target = { kind: 'base' } | { kind: 'faction'; id: FactionId };

interface EditNode {
  id: string;
  kind: 'base' | 'branch';
  editable: boolean;
  source: SkillNodeDef;
}

const headerHeight = 64;

export class FactionEditorScene implements Scene {
  readonly root = new Container();

  private library: SkillLibrary = loadSkills();
  private target: Target | null = null;
  private nodes: EditNode[] = [];
  private selectedId = 'core';
  private readonly spots = new Map<string, { x: number; y: number }>();
  private frame = { minX: 0, minY: 0, scale: 1, originX: 0, originY: 0 };
  private drag: { source: SkillNodeDef; x: number; y: number; px: number; py: number } | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private view = { w: 1280, h: 800 };
  private armed = true;

  private readonly backdrop = new Graphics();
  private readonly edges = new Graphics();
  private readonly dots = new Container();
  private readonly title = new Text({
    text: text.editorFactions,
    style: { fontFamily: font.display, fontSize: 28, fill: theme.parchment },
  });
  private readonly status = new Text({
    text: 'Wybierz pień albo frakcję. Pień wydaje punkty ogólne, odnoga punkty frakcyjne.',
    style: { fontFamily: font.body, fontSize: 14, fill: theme.muted, wordWrap: true, wordWrapWidth: 640 },
  });
  private readonly back: MenuButton;
  private readonly basePick: MenuButton;
  private readonly factionPicks: MenuButton[];

  private readonly onMove = (event: PointerEvent) => {
    if (!this.drag) return;
    const point = this.point(event);
    this.drag.source.x = this.drag.x + (point.x - this.drag.px) / this.frame.scale;
    this.drag.source.y = this.drag.y + (point.y - this.drag.py) / this.frame.scale;
    this.paint(false);
  };

  private readonly onUp = () => {
    if (!this.drag) return;
    this.drag = null;
    saveSkills(this.library);
    this.paint(true);
  };

  constructor(private readonly ctx: AppContext) {
    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.basePick = new MenuButton('Pień ogólny', 'primary', () => this.open({ kind: 'base' }), 280, 52);
    this.factionPicks = factions.map(
      (faction) => new MenuButton(faction.name, 'normal', () => this.open({ kind: 'faction', id: faction.id }), 280, 52),
    );
    this.title.anchor.set(0, 0.5);
    this.edges.eventMode = 'none';
    this.root.addChild(
      this.backdrop,
      this.edges,
      this.dots,
      this.title,
      this.status,
      this.back,
      this.basePick,
      ...this.factionPicks,
    );
  }

  enter() {
    this.canvas = document.querySelector('canvas');
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    this.library = loadSkills();
    this.armed = true;
  }

  exit() {
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.canvas = null;
    closeEditorPanel();
  }

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') this.leave();
  }

  resize(width: number, height: number) {
    this.view = { w: width, h: height };
    this.backdrop.clear();
    this.backdrop.rect(0, 0, width, height);
    this.backdrop.fill(theme.hud);
    this.back.position.set(16, 12);
    this.title.position.set(140, 32);
    const editing = this.target !== null;
    this.basePick.visible = !editing;
    for (const button of this.factionPicks) button.visible = !editing;
    this.edges.visible = editing;
    this.dots.visible = editing;
    this.status.position.set(24, height - 36);
    this.status.style.wordWrapWidth = Math.max(200, width - (editing ? 380 : 48));
    if (!editing) {
      this.title.text = text.editorFactions;
      const buttonWidth = Math.min(280, width - 48);
      const picks = [this.basePick, ...this.factionPicks];
      picks.forEach((button, index) => {
        button.setWidth(buttonWidth);
        button.position.set((width - buttonWidth) / 2, 120 + index * 66);
      });
      return;
    }
    this.paint(true);
  }

  private open(target: Target) {
    this.target = target;
    this.selectedId = 'core';
    this.ctx.audio.click();
    const faction = target.kind === 'faction' ? getFaction(target.id) : null;
    this.title.text = target.kind === 'base' ? 'Pień ogólny' : (faction?.name ?? text.editorFactions);
    this.status.text = target.kind === 'base'
      ? 'Przeciągnij punkt. Nowe punkty pnia kosztują punkty ogólne.'
      : 'Pień zostaje bez zmian. Nowe odnogi kosztują punkty frakcyjne.';
    this.reload();
    this.mountForm();
    this.resize(this.view.w, this.view.h);
  }

  private reload() {
    if (!this.target) {
      this.nodes = [];
      return;
    }
    if (this.target.kind === 'base') {
      this.nodes = this.library.base.map((source) => ({
        id: source.id,
        kind: 'base',
        editable: true,
        source,
      }));
      return;
    }
    const faction = this.target.id;
    this.nodes = [
      ...this.library.base.map((source) => ({
        id: source.id,
        kind: 'base' as const,
        editable: false,
        source,
      })),
      ...this.library.branches[faction].map((source) => ({
        id: source.id,
        kind: 'branch' as const,
        editable: true,
        source,
      })),
    ];
  }

  private paint(refit: boolean) {
    if (this.nodes.length === 0) return;
    if (refit || this.frame.scale <= 0) this.fit();
    this.spots.clear();
    for (const node of this.nodes) {
      this.spots.set(node.id, {
        x: this.frame.originX + (node.source.x - this.frame.minX) * this.frame.scale,
        y: this.frame.originY + (node.source.y - this.frame.minY) * this.frame.scale,
      });
    }
    this.drawEdges();
    this.drawDots();
  }

  private fit() {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const node of this.nodes) {
      minX = Math.min(minX, node.source.x);
      maxX = Math.max(maxX, node.source.x);
      minY = Math.min(minY, node.source.y);
      maxY = Math.max(maxY, node.source.y);
    }
    const spanX = Math.max(0.01, maxX - minX);
    const spanY = Math.max(0.01, maxY - minY);
    const left = 24;
    const right = this.target ? 360 : 48;
    const availW = Math.max(80, this.view.w - left - right);
    const availH = Math.max(80, this.view.h - headerHeight - 56);
    const scale = Math.min(availW / spanX, availH / spanY);
    const usedW = spanX * scale;
    const usedH = spanY * scale;
    this.frame = {
      minX,
      minY,
      scale,
      originX: left + (availW - usedW) / 2,
      originY: headerHeight + 16 + (availH - usedH) / 2,
    };
  }

  private drawEdges() {
    const art = this.edges;
    art.clear();
    const color = this.branchColor();
    for (const node of this.nodes) {
      const spot = this.spots.get(node.id);
      if (!spot) continue;
      for (const parentId of node.source.requires) {
        const parent = this.spots.get(parentId);
        if (!parent) continue;
        art.moveTo(parent.x, parent.y);
        art.lineTo(spot.x, spot.y);
        art.stroke({
          width: node.kind === 'branch' ? 5 : 2.5,
          color: node.kind === 'branch' ? color : 0x5c4632,
          alpha: node.editable ? 0.95 : 0.4,
          cap: 'round',
        });
      }
    }
  }

  private drawDots() {
    for (const child of this.dots.removeChildren()) child.destroy({ children: true });
    const color = this.branchColor();
    for (const node of this.nodes) {
      const spot = this.spots.get(node.id);
      if (!spot) continue;
      const dot = new Container();
      dot.position.set(spot.x, spot.y);
      dot.eventMode = 'static';
      dot.cursor = node.editable ? 'grab' : 'default';
      const art = new Graphics();
      const radius = node.id === 'core' ? 20 : 14;
      art.circle(0, 0, radius);
      art.fill(node.kind === 'branch' ? color : 0xe4d3ae);
      art.stroke({ width: node.id === this.selectedId ? 3 : 1.5, color: node.editable ? theme.gold : 0x6a5c40 });
      if (!node.editable) {
        art.circle(0, 0, radius);
        art.fill({ color: 0x000000, alpha: 0.35 });
      }
      art.eventMode = 'none';
      const label = new Text({
        text: node.source.name,
        style: { fontFamily: font.body, fontSize: 13, fill: node.editable ? theme.parchment : theme.muted },
      });
      label.anchor.set(0.5, 0);
      label.y = radius + 4;
      label.eventMode = 'none';
      dot.addChild(art, label);
      dot.hitArea = new Circle(0, 0, radius + 8);
      dot.on('pointerdown', (event) => {
        event.stopPropagation();
        this.selectedId = node.id;
        if (node.editable) {
          const point = this.point(event.nativeEvent as PointerEvent);
          this.drag = { source: node.source, x: node.source.x, y: node.source.y, px: point.x, py: point.y };
        } else {
          this.status.text = 'Pień zostaje bez zmian. Dodaj odnogę obok niego.';
        }
        this.ctx.audio.click();
        this.mountForm();
        this.paint(false);
      });
      this.dots.addChild(dot);
    }
  }

  private mountForm() {
    if (!this.target) return;
    const node = this.nodes.find((item) => item.id === this.selectedId) ?? this.nodes[0];
    const target = this.target;
    openEditorPanel((root) => {
      const add = button('Dodaj punkt');
      add.onclick = () => this.addNode();
      const restore = button('Przywróć oryginał');
      restore.onclick = () => this.restore();
      root.append(heading(target.kind === 'base' ? 'Punkty ogólne' : 'Punkty frakcyjne'), add, restore);
      if (target.kind === 'base') {
        numberField(root, 'Pula punktów ogólnych', this.library.generalPool, 0, 40, (value) => {
          this.library.generalPool = Math.round(value);
          saveSkills(this.library);
        });
      } else {
        numberField(root, `Pula frakcji (${getFaction(target.id)?.name ?? ''})`, this.library.factionPools[target.id], 0, 40, (value) => {
          this.library.factionPools[target.id] = Math.round(value);
          saveSkills(this.library);
        });
      }
      if (!node) return;
      root.append(heading(node.editable ? 'Wybrany punkt' : 'Pień (bez zmian)'));
      if (!node.editable) {
        const note = document.createElement('p');
        note.textContent = `${node.source.name}. ${node.source.effect}`;
        root.append(note);
        return;
      }
      textField(root, 'Nazwa', node.source.name, (value) => {
        node.source.name = value || node.id;
        saveSkills(this.library);
        this.paint(false);
      });
      textField(root, 'Opis', node.source.effect, (value) => {
        node.source.effect = value;
        saveSkills(this.library);
      });
      if (node.id !== 'core') {
        numberField(root, 'Koszt', node.source.cost, 0, 10, (value) => {
          node.source.cost = Math.round(value);
          saveSkills(this.library);
        });
        const remove = button('Usuń punkt');
        remove.onclick = () => this.deleteSelected();
        root.append(remove);
      }
    });
  }

  private addNode() {
    if (!this.target) return;
    const parent = this.nodes.find((item) => item.id === this.selectedId)?.source
      ?? this.nodes.find((item) => item.id === 'core')?.source
      ?? this.nodes[0]?.source;
    if (!parent) return;
    const created: SkillNodeDef = {
      id: `node-${Date.now().toString(36)}`,
      name: this.target.kind === 'base' ? 'Nowy punkt' : 'Nowa odnoga',
      effect: 'Opis umiejętności.',
      cost: 1,
      pool: this.target.kind === 'base' ? 'general' : 'faction',
      x: parent.x + 0.55,
      y: parent.y - 0.45,
      requires: [parent.id],
    };
    if (this.target.kind === 'base') this.library.base.push(created);
    else this.library.branches[this.target.id].push(created);
    this.selectedId = created.id;
    saveSkills(this.library);
    this.reload();
    this.paint(true);
    this.mountForm();
    this.ctx.audio.click();
  }

  private deleteSelected() {
    const node = this.nodes.find((item) => item.id === this.selectedId);
    if (!node || !node.editable || node.id === 'core' || !this.target) {
      this.status.text = 'Tego punktu nie da się usunąć.';
      return;
    }
    if (this.requiredBy(node.id)) {
      this.status.text = 'Najpierw usuń punkty, które od niego zależą.';
      return;
    }
    if (this.target.kind === 'base') this.library.base = this.library.base.filter((item) => item.id !== node.id);
    else this.library.branches[this.target.id] = this.library.branches[this.target.id].filter((item) => item.id !== node.id);
    this.selectedId = 'core';
    saveSkills(this.library);
    this.reload();
    this.paint(true);
    this.mountForm();
  }

  private requiredBy(id: string): boolean {
    const all = [
      ...this.library.base,
      ...this.library.branches.dwarf,
      ...this.library.branches.elf,
      ...this.library.branches.orc,
    ];
    return all.some((node) => node.requires.includes(id));
  }

  private restore() {
    this.library = resetSkills();
    this.selectedId = 'core';
    this.reload();
    this.paint(true);
    this.mountForm();
    this.status.text = 'Przywrócono drzewka z plików.';
    this.ctx.audio.click();
  }

  private branchColor(): number {
    if (this.target?.kind === 'faction') return getFaction(this.target.id)?.color ?? theme.gold;
    return theme.gold;
  }

  private point(event: PointerEvent): { x: number; y: number } {
    const rect = this.canvas?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: (event.clientX - rect.left) * (this.view.w / rect.width),
      y: (event.clientY - rect.top) * (this.view.h / rect.height),
    };
  }

  private leave() {
    if (!this.armed) return;
    this.ctx.audio.click();
    if (this.target) {
      this.target = null;
      this.drag = null;
      closeEditorPanel();
      this.edges.clear();
      for (const child of this.dots.removeChildren()) child.destroy({ children: true });
      this.status.text = 'Wybierz pień albo frakcję. Pień wydaje punkty ogólne, odnoga punkty frakcyjne.';
      this.resize(this.view.w, this.view.h);
      return;
    }
    this.armed = false;
    closeEditorPanel();
    queueMicrotask(() => this.ctx.scenes.go('editor'));
  }
}

function heading(value: string): HTMLElement {
  const title = document.createElement('strong');
  title.textContent = value;
  return title;
}

function button(value: string): HTMLButtonElement {
  const item = document.createElement('button');
  item.type = 'button';
  item.textContent = value;
  return item;
}

function textField(root: HTMLElement, name: string, value: string, onInput: (value: string) => void) {
  const label = document.createElement('label');
  label.textContent = name;
  const input = document.createElement('input');
  input.value = value;
  input.oninput = () => onInput(input.value);
  root.append(label, input);
}

function numberField(
  root: HTMLElement,
  name: string,
  value: number,
  min: number,
  max: number,
  onInput: (value: number) => void,
) {
  const label = document.createElement('label');
  label.textContent = name;
  const input = document.createElement('input');
  input.type = 'number';
  input.min = String(min);
  input.max = String(max);
  input.step = '1';
  input.value = String(value);
  input.oninput = () => {
    const next = Number(input.value);
    if (!Number.isFinite(next)) return;
    onInput(Math.min(max, Math.max(min, next)));
  };
  root.append(label, input);
}
