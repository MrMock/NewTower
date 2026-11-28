import type { FactionId } from '../data/factions';

/** Wybór gracza, żyje dłużej niż pojedynczy ekran. */
export class CampaignState {
  faction: FactionId | null = null;
  missionId: string | null = null;
  /** Id ukończonych punktów. Puste, dopóki nie ma rozgrywki. */
  readonly cleared = new Set<string>();
  private readonly learnedSkills = new Map<FactionId, Set<string>>();

  /** Umiejętności danej frakcji. Korzeń „core” jest od początku. */
  skillsOf(faction: FactionId): Set<string> {
    let known = this.learnedSkills.get(faction);
    if (!known) {
      known = new Set(['core']);
      this.learnedSkills.set(faction, known);
    }
    return known;
  }

  rememberSkill(faction: FactionId, id: string) {
    this.skillsOf(faction).add(id);
  }
}
