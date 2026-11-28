export interface MissionNode {
  id: string;
  name: string;
  /** Krótki opis w pasku na dole mapy. */
  blurb: string;
  /** Pozycja na szkicu mapy, od 0 do 1. */
  x: number;
  y: number;
  /** Id punktu, który trzeba ukończyć. Null oznacza start szlaku. */
  requires: string | null;
  levelId: string;
}

/**
 * Szlak w stylu mapy kampanii: idziesz od bramy do cytadeli.
 * Na razie każdy punkt otwiera ten sam szkic planszy.
 */
export const campaignNodes: MissionNode[] = [
  {
    id: 'gate',
    name: 'Brama północna',
    blurb: 'Pierwsza brama. Droga wchodzi w dolinę.',
    x: 0.16,
    y: 0.74,
    requires: null,
    levelId: 'level-1',
  },
  {
    id: 'grove',
    name: 'Gaj',
    blurb: 'Ścieżka chowa się między drzewami.',
    x: 0.34,
    y: 0.48,
    requires: 'gate',
    levelId: 'level-1',
  },
  {
    id: 'ford',
    name: 'Bród',
    blurb: 'Płytka rzeka i wąskie dojście.',
    x: 0.52,
    y: 0.66,
    requires: 'grove',
    levelId: 'level-1',
  },
  {
    id: 'mine',
    name: 'Kopalnia',
    blurb: 'Szyby w zboczu, krótki oddech między falami.',
    x: 0.62,
    y: 0.36,
    requires: 'ford',
    levelId: 'level-1',
  },
  {
    id: 'pass',
    name: 'Przełęcz',
    blurb: 'Wąski przesmyk między skałami.',
    x: 0.78,
    y: 0.56,
    requires: 'mine',
    levelId: 'level-1',
  },
  {
    id: 'citadel',
    name: 'Cytadela',
    blurb: 'Ostatni punkt przed twierdzą.',
    x: 0.86,
    y: 0.26,
    requires: 'pass',
    levelId: 'level-1',
  },
];

export function isMissionOpen(node: MissionNode, cleared: ReadonlySet<string>): boolean {
  return node.requires === null || cleared.has(node.requires);
}

export function getMission(id: string | null): MissionNode | undefined {
  return campaignNodes.find((node) => node.id === id);
}
