import type { AudioBus } from '../audio/AudioBus';
import type { SettingsStore } from '../config/settings';
import type { CampaignState } from './campaign';
import type { SceneManager } from './SceneManager';

export interface AppContext {
  readonly scenes: SceneManager;
  readonly audio: AudioBus;
  readonly settings: SettingsStore;
  readonly campaign: CampaignState;
}
