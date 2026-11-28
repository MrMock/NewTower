import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { BOARD_MARGIN, CELL_PX, PATH_WIDTH } from './board';
import { loadProps } from '../data/propStore';
import type { LevelDef } from '../data/types';
import { font } from '../config/theme';

/** Obrazki postawione w edytorze mapy. Drzewa z narzędzia Drzewo rysuje paintBoard. */
export function syncPropLayer(layer: Container, level: LevelDef) {
  for (const child of layer.removeChildren()) child.destroy({ children: true, texture: false, textureSource: false });
  const catalog = loadProps();
  for (const placed of level.props ?? []) {
    const def = catalog.find((item) => item.id === placed.propId);
    const x = ((placed.c + BOARD_MARGIN) * PATH_WIDTH + PATH_WIDTH / 2) * CELL_PX;
    const y = ((placed.r + BOARD_MARGIN + 1) * PATH_WIDTH) * CELL_PX;
    const target = PATH_WIDTH * CELL_PX * (def?.height ?? 1);
    const wrap = new Container();
    wrap.position.set(x, y);
    wrap.eventMode = 'none';
    if (def?.image) {
      const sprite = new Sprite(Texture.from(def.image));
      sprite.anchor.set(0.5, 1);
      const fit = () => {
        const height = sprite.texture.height || target;
        sprite.scale.set(target / height);
      };
      fit();
      sprite.texture.on('update', fit);
      wrap.addChild(sprite);
    } else {
      const art = new Graphics();
      art.roundRect(-target / 2, -target, target, target, 3);
      art.fill(0x8e9a55);
      const caption = new Text({
        text: def?.name ?? 'obiekt',
        style: { fontFamily: font.body, fontSize: 11, fill: 0xf4ecdc },
      });
      caption.anchor.set(0.5, 1);
      caption.y = -4;
      wrap.addChild(art, caption);
    }
    layer.addChild(wrap);
  }
}
