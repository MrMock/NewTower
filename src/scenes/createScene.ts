import type { AppContext } from '../core/context';
import type { Scene } from '../core/Scene';
import type { SceneId } from '../core/SceneManager';
import { CampaignMapScene } from './CampaignMapScene';
import { EditorHubScene } from './EditorHubScene';
import { EditorScene } from './EditorScene';
import { FactionEditorScene } from './FactionEditorScene';
import { UnitEditorScene } from './UnitEditorScene';
import { FactionScene } from './FactionScene';
import { GameScene } from './GameScene';
import { MainMenuScene } from './MainMenuScene';
import { OptionsScene } from './OptionsScene';
import { SkillTreeScene } from './SkillTreeScene';

export function createScene(id: SceneId, ctx: AppContext): Scene {
  switch (id) {
    case 'menu':
      return new MainMenuScene(ctx);
    case 'options':
      return new OptionsScene(ctx);
    case 'factions':
      return new FactionScene(ctx);
    case 'campaign':
      return new CampaignMapScene(ctx);
    case 'skills':
      return new SkillTreeScene(ctx);
    case 'game':
      return new GameScene(ctx);
    case 'editor':
      return new EditorHubScene(ctx);
    case 'map-editor':
      return new EditorScene(ctx);
    case 'unit-editor':
      return new UnitEditorScene(ctx);
    case 'faction-editor':
      return new FactionEditorScene(ctx);
    default: {
      const unreachable: never = id;
      return unreachable;
    }
  }
}
