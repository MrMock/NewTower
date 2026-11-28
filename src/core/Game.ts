import { Application } from 'pixi.js';
import { AudioBus } from '../audio/AudioBus';
import { SettingsStore } from '../config/settings';
import { theme } from '../config/theme';
import type { AppContext } from './context';
import { CampaignState } from './campaign';
import { SceneManager } from './SceneManager';
import { createScene } from '../scenes/createScene';

export class Game {
  private readonly app = new Application();

  async start(host: HTMLElement): Promise<void> {
    await this.app.init({
      resizeTo: window,
      background: theme.bg,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
      roundPixels: true,
    });

    this.app.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    host.appendChild(this.app.canvas);

    const settings = new SettingsStore();
    const audio = new AudioBus((bus) => settings.get()[bus]);
    const campaign = new CampaignState();
    const holder: { scenes: SceneManager | null } = { scenes: null };
    const ctx: AppContext = {
      audio,
      settings,
      campaign,
      get scenes() {
        if (!holder.scenes) throw new Error('Sceny nie są jeszcze gotowe');
        return holder.scenes;
      },
    };
    holder.scenes = new SceneManager(this.app.stage, (id) => createScene(id, ctx));
    const scenes = holder.scenes;

    this.app.renderer.on('resize', () => {
      scenes.resize(this.app.screen.width, this.app.screen.height);
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key.startsWith('Arrow')) {
        event.preventDefault();
      }
      if (event.repeat) return;
      scenes.onKey(event.key);
    });

    scenes.resize(this.app.screen.width, this.app.screen.height);
    scenes.go('menu');

    this.app.ticker.add((ticker) => {
      scenes.update(ticker.deltaMS / 1000);
    });
  }
}
