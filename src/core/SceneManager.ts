import type { Container } from 'pixi.js';
import type { Scene } from './Scene';

export type SceneId = 'menu' | 'options' | 'factions' | 'campaign' | 'skills' | 'game' | 'editor' | 'map-editor' | 'unit-editor' | 'faction-editor';

export class SceneManager {
  private current: Scene | null = null;
  private width = 1;
  private height = 1;

  constructor(
    private readonly stage: Container,
    private readonly factory: (id: SceneId) => Scene,
  ) {}

  go(id: SceneId) {
    if (this.current) {
      this.current.exit();
      this.stage.removeChild(this.current.root);
      this.current.root.destroy({ children: true });
    }

    const next = this.factory(id);
    this.current = next;
    this.stage.addChild(next.root);
    next.resize(this.width, this.height);
    next.enter();
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.current?.resize(width, height);
  }

  update(dt: number) {
    this.current?.update(dt);
  }

  onKey(key: string) {
    this.current?.onKey?.(key);
  }
}
