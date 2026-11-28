import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { font, theme } from '../config/theme';
import { loadLevel } from '../data/levelStore';
import { levels } from '../data/levels';
import type { UnitDef } from '../data/unitTypes';
import { loadUnits, resetUnits, saveUnits } from '../data/unitStore';
import { readImageFile } from '../data/propStore';
import { text } from '../i18n/pl';
import { closeEditorPanel, openEditorPanel } from '../ui/editorPanel';
import { MenuButton } from '../ui/MenuButton';

export class UnitEditorScene implements Scene {
  readonly root = new Container();

  private units = loadUnits();
  private selected = 0;
  private readonly backdrop = new Graphics();
  private readonly list = new Container();
  private readonly preview = new Container();
  private readonly title = new Text({
    text: text.editorUnits,
    style: { fontFamily: font.display, fontSize: 28, fill: theme.parchment },
  });
  private readonly note = new Text({
    text: 'Bez obrazka zostaje figura. Rozmiar 1 mieści się w rzędzie, 2 zajmuje dwa miejsca.',
    style: { fontFamily: font.body, fontSize: 14, fill: theme.muted, wordWrap: true, wordWrapWidth: 280 },
  });
  private readonly back: MenuButton;
  private armed = true;

  constructor(private readonly ctx: AppContext) {
    this.back = new MenuButton(text.back, 'normal', () => this.leave(), 112, 40);
    this.title.anchor.set(0, 0.5);
    this.root.addChild(this.backdrop, this.list, this.preview, this.title, this.note, this.back);
  }

  enter() {
    this.armed = true;
    this.mountForm();
  }

  exit() {
    closeEditorPanel();
  }

  update(_dt: number) {}

  onKey(key: string) {
    if (key === 'Escape') this.leave();
  }

  resize(width: number, height: number) {
    this.backdrop.clear();
    this.backdrop.rect(0, 0, width, height);
    this.backdrop.fill(theme.hud);
    this.back.position.set(16, 12);
    this.title.position.set(140, 32);
    this.note.position.set(24, height - 72);
    this.note.style.wordWrapWidth = Math.max(180, Math.min(280, width * 0.28));
    this.rebuildList();
    this.preview.position.set(Math.min(560, width * 0.42), height * 0.45);
  }

  private rebuildList() {
    for (const child of this.list.removeChildren()) child.destroy({ children: true });
    this.units.forEach((unit, index) => {
      const button = new MenuButton(unit.name || unit.id, index === this.selected ? 'primary' : 'normal', () => {
        this.selected = index;
        this.rebuildList();
        this.mountForm();
        this.drawPreview();
      }, 220, 36);
      button.position.set(24, 80 + index * 44);
      this.list.addChild(button);
    });
    this.drawPreview();
  }

  private drawPreview() {
    for (const child of this.preview.removeChildren()) child.destroy({ children: true });
    const unit = this.units[this.selected];
    if (!unit) return;
    if (unit.image) {
      const sprite = new Sprite(Texture.from(unit.image));
      sprite.anchor.set(0.5);
      const fit = () => {
        const height = sprite.texture.height || 120;
        sprite.scale.set((90 * unit.size) / height);
      };
      fit();
      sprite.texture.on('update', fit);
      this.preview.addChild(sprite);
      return;
    }
    const art = new Graphics();
    const scale = 36 * unit.size;
    art.circle(0, -scale * 0.7, scale * 0.35);
    art.fill(unit.color);
    art.roundRect(-scale * 0.4, -scale * 0.3, scale * 0.8, scale, 10);
    art.fill(unit.color);
    this.preview.addChild(art);
  }

  private mountForm() {
    const unit = this.units[this.selected];
    if (!unit) return;
    openEditorPanel((root) => {
      root.append(heading('Wygląd i statystyki'));
      textField(root, 'Nazwa', unit.name, (value) => {
        unit.name = value || unit.id;
        this.persist(true);
      });
      numberField(root, 'HP', unit.hp, 1, 9999, (value) => {
        unit.hp = value;
        this.persist(false);
      });
      numberField(root, 'Rozmiar (1 albo 2)', unit.size, 1, 2, (value) => {
        unit.size = Math.round(value);
        this.persist(true);
      });
      numberField(root, 'Pancerz fizyczny', unit.armor, 0, 100, (value) => {
        unit.armor = value;
        this.persist(false);
      });
      numberField(root, 'Pancerz magiczny', unit.magicArmor, 0, 100, (value) => {
        unit.magicArmor = value;
        this.persist(false);
      });
      numberField(root, 'Szybkość', unit.speed, 0.2, 6, (value) => {
        unit.speed = value;
        this.persist(false);
      });
      numberField(root, 'Złoto za pokonanie', unit.reward, 0, 200, (value) => {
        unit.reward = value;
        this.persist(false);
      });
      const file = document.createElement('input');
      file.type = 'file';
      file.accept = 'image/*';
      file.onchange = () => {
        const picked = file.files?.[0];
        if (!picked) return;
        void readImage(picked, unit, () => {
          this.persist(true);
          this.mountForm();
        });
      };
      root.append(caption('Obrazek'), file);
      const clear = button('Usuń obrazek');
      clear.onclick = () => {
        delete unit.image;
        this.persist(true);
        this.mountForm();
      };
      const add = button('Dodaj jednostkę');
      add.onclick = () => this.addUnit();
      const remove = button('Usuń jednostkę');
      remove.onclick = () => this.removeUnit();
      const reset = button('Przywróć oryginalne');
      reset.onclick = () => {
        this.units = resetUnits();
        this.selected = 0;
        this.rebuildList();
        this.mountForm();
      };
      root.append(clear, add, remove, reset);
    });
  }

  private addUnit() {
    const created: UnitDef = {
      id: `unit-${Date.now().toString(36)}`,
      name: 'Nowa jednostka',
      hp: 40,
      size: 1,
      speed: 1.2,
      reward: 5,
      armor: 0,
      magicArmor: 0,
      color: 0xc4a574,
    };
    this.units.push(created);
    this.selected = this.units.length - 1;
    this.persist(true);
    this.mountForm();
  }

  private removeUnit() {
    const unit = this.units[this.selected];
    if (!unit || this.units.length <= 1) return;
    if (unitIsUsed(unit.id)) {
      this.note.text = 'Ta jednostka jest w fali. Najpierw podmień ją w edytorze map.';
      return;
    }
    this.units.splice(this.selected, 1);
    this.selected = Math.max(0, this.selected - 1);
    this.persist(true);
    this.mountForm();
  }

  private persist(redraw: boolean) {
    saveUnits(this.units);
    if (redraw) {
      this.rebuildList();
      this.drawPreview();
    }
  }

  private leave() {
    if (!this.armed) return;
    this.armed = false;
    closeEditorPanel();
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go('editor'));
  }
}

function unitIsUsed(id: string): boolean {
  return levels.some((level) => loadLevel(level.id).waves.some((wave) => wave.groups.some((group) => group.enemyId === id)));
}

async function readImage(file: File, unit: UnitDef, done: () => void) {
  const image = await readImageFile(file);
  if (!image) return;
  unit.image = image;
  done();
}

function heading(value: string): HTMLElement {
  const title = document.createElement('strong');
  title.textContent = value;
  return title;
}

function caption(value: string): HTMLElement {
  const item = document.createElement('label');
  item.textContent = value;
  return item;
}

function button(value: string): HTMLButtonElement {
  const item = document.createElement('button');
  item.type = 'button';
  item.textContent = value;
  return item;
}

function textField(root: HTMLElement, name: string, value: string, onInput: (value: string) => void) {
  const item = caption(name);
  const input = document.createElement('input');
  input.value = value;
  input.oninput = () => onInput(input.value);
  root.append(item, input);
}

function numberField(
  root: HTMLElement,
  name: string,
  value: number,
  min: number,
  max: number,
  onInput: (value: number) => void,
) {
  const item = caption(name);
  const input = document.createElement('input');
  input.type = 'number';
  input.min = String(min);
  input.max = String(max);
  input.step = '0.1';
  input.value = String(value);
  input.oninput = () => {
    const next = Number(input.value);
    if (!Number.isFinite(next)) return;
    onInput(Math.min(max, Math.max(min, next)));
  };
  root.append(item, input);
}
