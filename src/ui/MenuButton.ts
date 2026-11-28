import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { font, theme } from '../config/theme';

export type ButtonKind = 'primary' | 'normal' | 'danger';

export class MenuButton extends Container {
  private readonly background = new Graphics();
  private readonly labelText: Text;
  private widthPx: number;
  private readonly heightPx: number;
  private hovered = false;

  constructor(
    label: string,
    private readonly kind: ButtonKind,
    private readonly onPress: () => void,
    width = 300,
    height = 52,
  ) {
    super();
    this.widthPx = width;
    this.heightPx = height;
    this.labelText = new Text({
      text: label,
      style: {
        fontFamily: font.body,
        fontSize: height < 46 ? 16 : 18,
        fontWeight: '600',
        fill: theme.parchment,
        letterSpacing: label.length > 1 ? 0.8 : 0,
      },
    });
    this.labelText.anchor.set(0.5);
    this.labelText.eventMode = 'none';
    this.addChild(this.background, this.labelText);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointerover', () => {
      this.hovered = true;
      this.draw();
    });
    this.on('pointerout', () => {
      this.hovered = false;
      this.draw();
    });
    this.on('pointertap', (event) => {
      event.stopPropagation();
      this.onPress();
    });
    this.draw();
  }

  setWidth(width: number) {
    this.widthPx = width;
    this.draw();
  }

  setLabel(label: string) {
    this.labelText.text = label;
  }

  get boxWidth() {
    return this.widthPx;
  }

  get boxHeight() {
    return this.heightPx;
  }

  private draw() {
    const colors = palette(this.kind);
    this.background.clear();
    this.background.roundRect(0, 0, this.widthPx, this.heightPx, 3);
    this.background.fill(this.hovered ? colors.hover : colors.fill);
    this.background.stroke({ width: 2, color: colors.line, alpha: this.hovered ? 1 : 0.95 });
    this.hitArea = new Rectangle(0, 0, this.widthPx, this.heightPx);
    this.labelText.position.set(this.widthPx / 2, this.heightPx / 2);
    this.labelText.style.fill = colors.label;
  }
}

function palette(kind: ButtonKind) {
  if (kind === 'primary') {
    return { fill: 0xe39b2e, hover: 0xf0b044, line: 0xffe7a8, label: 0x4a2c12 };
  }
  if (kind === 'danger') {
    return { fill: 0xc4513f, hover: 0xd46250, line: 0xf3c2b6, label: theme.parchment };
  }
  return { fill: 0xd7a45a, hover: 0xe4b56e, line: 0xf6e0a8, label: 0x4a2c12 };
}
