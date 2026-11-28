import type { Container } from 'pixi.js';

export interface Scene {
  readonly root: Container;
  enter(): void;
  exit(): void;
  /** `dt` w sekundach. */
  update(dt: number): void;
  resize(width: number, height: number): void;
  onKey?(key: string): void;
}
