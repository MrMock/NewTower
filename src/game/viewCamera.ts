import type { Container } from 'pixi.js';

export interface ViewRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Przesuwanie i lekkie przybliżenie mapy. */
export class ViewCamera {
  x = 0;
  y = 0;
  zoom = 1;
  readonly minZoom = 0.7;
  readonly maxZoom = 1.45;

  zoomAt(world: Container, screenX: number, screenY: number, next: number) {
    const local = world.toLocal({ x: screenX, y: screenY });
    this.zoom = Math.min(this.maxZoom, Math.max(this.minZoom, next));
    this.x = screenX - local.x * this.zoom;
    this.y = screenY - local.y * this.zoom;
  }

  apply(world: Container, mapW: number, mapH: number, view: ViewRect) {
    const width = mapW * this.zoom;
    const height = mapH * this.zoom;
    const minX = Math.min(view.left, view.right - width);
    const maxX = Math.max(view.left, view.right - width);
    const minY = Math.min(view.top, view.bottom - height);
    const maxY = Math.max(view.top, view.bottom - height);
    this.x = Math.min(maxX, Math.max(minX, this.x));
    this.y = Math.min(maxY, Math.max(minY, this.y));
    world.scale.set(this.zoom);
    world.position.set(this.x, this.y);
  }
}
