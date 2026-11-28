import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import type { SceneId } from '../core/SceneManager';
import { font, theme } from '../config/theme';
import { text } from '../i18n/pl';
import { requestQuit } from '../platform/quit';
import { Backdrop } from '../ui/Backdrop';
import { MenuButton } from '../ui/MenuButton';

export class MainMenuScene implements Scene {
  readonly root = new Container();

  private readonly backdrop = new Backdrop();
  private readonly titleStyle = new TextStyle({
    fontFamily: font.display,
    fontSize: 64,
    fill: theme.ink,
    fontWeight: '700',
    stroke: { color: 0xfff6e0, width: 5 },
  });
  private readonly title = new Text({ text: text.title, style: this.titleStyle });
  private readonly subtitle = new Text({
    text: text.subtitle,
    style: {
      fontFamily: font.body,
      fontSize: 14,
      fill: 0x8a4b16,
      letterSpacing: 3.2,
      fontWeight: '600',
    },
  });
  private readonly rule = new Graphics();
  private readonly footer = new Text({
    text: text.footer,
    style: { fontFamily: font.body, fontSize: 14, fill: theme.ink },
  });
  private readonly confirm = new Container();
  private readonly dim = new Graphics();
  private readonly panel = new Graphics();
  private readonly confirmTitle = new Text({
    text: text.quitTitle,
    style: {
      fontFamily: font.display,
      fontSize: 28,
      fill: theme.ink,
    },
  });
  private readonly confirmBody = new Text({
    text: text.quitBody,
    style: {
      fontFamily: font.body,
      fontSize: 16,
      fill: 0x6d5340,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 360,
    },
  });

  private readonly start: MenuButton;
  private readonly options: MenuButton;
  private readonly editor: MenuButton;
  private readonly exitButton: MenuButton;
  private readonly quitYes: MenuButton;
  private readonly quitNo: MenuButton;
  private armed = true;

  constructor(private readonly ctx: AppContext) {
    this.start = new MenuButton(text.start, 'primary', () => this.go('factions'));
    this.options = new MenuButton(text.options, 'normal', () => this.go('options'));
    this.editor = new MenuButton(text.editor, 'normal', () => this.go('editor'));
    this.exitButton = new MenuButton(text.exit, 'danger', () => this.openQuit());
    this.quitYes = new MenuButton(text.quitYes, 'danger', () => this.confirmQuit(), 140, 46);
    this.quitNo = new MenuButton(text.quitNo, 'normal', () => this.closeQuit(), 140, 46);

    this.title.anchor.set(0.5, 0);
    this.subtitle.anchor.set(0.5, 0);
    this.footer.anchor.set(0.5, 1);
    this.confirmTitle.anchor.set(0.5, 0);
    this.confirmBody.anchor.set(0.5, 0);

    this.dim.eventMode = 'static';
    this.dim.on('pointertap', (event) => event.stopPropagation());
    this.confirm.addChild(this.dim, this.panel, this.confirmTitle, this.confirmBody, this.quitNo, this.quitYes);
    this.confirm.visible = false;

    this.root.addChild(
      this.backdrop,
      this.title,
      this.subtitle,
      this.rule,
      this.start,
      this.options,
      this.editor,
      this.exitButton,
      this.footer,
      this.confirm,
    );
  }

  enter() {}

  exit() {}

  update(_dt: number) {}

  onKey(key: string) {
    if (this.confirm.visible) {
      if (key === 'Escape') this.closeQuit();
      if (key === 'Enter') this.confirmQuit();
      return;
    }
    if (key === 'Enter') this.go('factions');
  }

  resize(width: number, height: number) {
    this.backdrop.resize(width, height);

    const buttonWidth = Math.min(320, Math.max(220, width - 64));
    this.start.setWidth(buttonWidth);
    this.options.setWidth(buttonWidth);
    this.editor.setWidth(buttonWidth);
    this.exitButton.setWidth(buttonWidth);

    const compact = height < 680;
    let titleSize = Math.round(Math.min(72, width * 0.062));
    this.titleStyle.fontSize = titleSize;
    while (this.title.width > width - 64 && titleSize > 32) {
      titleSize -= 2;
      this.titleStyle.fontSize = titleSize;
    }
    const titleGap = compact ? 8 : 12;
    const buttonGap = compact ? 10 : 14;

    const block =
      this.title.height +
      titleGap +
      this.subtitle.height +
      46 +
      this.start.boxHeight * 4 +
      buttonGap * 3;
    let y = Math.max(28, (height - block) / 2 - 8);

    this.title.position.set(width / 2, y);
    y += this.title.height + titleGap;
    this.subtitle.position.set(width / 2, y);
    y += this.subtitle.height + 16;

    const ruleWidth = Math.min(160, buttonWidth * 0.5);
    this.rule.clear();
    this.rule.moveTo(width / 2 - ruleWidth / 2, y);
    this.rule.lineTo(width / 2 + ruleWidth / 2, y);
    this.rule.stroke({ width: 1, color: theme.gold, alpha: 0.75 });
    y += 28;

    const x = (width - buttonWidth) / 2;
    for (const button of [this.start, this.options, this.editor, this.exitButton]) {
      button.position.set(x, y);
      y += button.boxHeight + buttonGap;
    }

    this.footer.position.set(width / 2, height - 22);
    this.footer.visible = !this.confirm.visible;
    this.layoutConfirm(width, height);
  }

  private layoutConfirm(width: number, height: number) {
    const panelWidth = Math.min(460, width - 40);
    const panelHeight = 280;
    const panelX = (width - panelWidth) / 2;
    const panelY = (height - panelHeight) / 2;

    this.dim.clear();
    this.dim.rect(0, 0, width, height);
    this.dim.fill({ color: 0x2a1a10, alpha: 0.45 });

    this.panel.clear();
    this.panel.roundRect(panelX, panelY, panelWidth, panelHeight, 8);
    this.panel.fill(0xfff6e0);
    this.panel.stroke({ width: 1.5, color: theme.gold, alpha: 0.85 });

    this.confirmBody.style.wordWrapWidth = panelWidth - 56;
    this.confirmTitle.position.set(width / 2, panelY + 26);
    this.confirmBody.position.set(width / 2, panelY + 74);

    const buttonWidth = 140;
    const buttonY = panelY + panelHeight - 70;
    this.quitNo.setWidth(buttonWidth);
    this.quitYes.setWidth(buttonWidth);
    this.quitNo.position.set(width / 2 - buttonWidth - 8, buttonY);
    this.quitYes.position.set(width / 2 + 8, buttonY);
  }

  private go(id: SceneId) {
    if (!this.armed) return;
    this.armed = false;
    this.ctx.audio.click();
    queueMicrotask(() => this.ctx.scenes.go(id));
  }

  private openQuit() {
    this.ctx.audio.click();
    this.confirmBody.text = text.quitBody;
    this.confirm.visible = true;
    this.setMenuChrome(false);
  }

  private closeQuit() {
    if (!this.confirm.visible) return;
    this.ctx.audio.click();
    this.confirm.visible = false;
    this.setMenuChrome(true);
  }

  private setMenuChrome(visible: boolean) {
    this.title.visible = visible;
    this.subtitle.visible = visible;
    this.rule.visible = visible;
    this.start.visible = visible;
    this.options.visible = visible;
    this.editor.visible = visible;
    this.exitButton.visible = visible;
    this.footer.visible = visible;
  }

  private confirmQuit() {
    if (!this.confirm.visible) return;
    this.ctx.audio.click();
    const handedToDesktop = requestQuit();
    if (!handedToDesktop) {
      this.confirmBody.text = text.quitStay;
    }
  }
}
