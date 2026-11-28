export interface Cell {
  c: number;
  r: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  /** Prędkość w polach planszy na sekundę. */
  speed: number;
  reward: number;
  color: number;
}

export interface WaveGroup {
  enemyId: string;
  count: number;
  /** Odstęp w sekundach między sztukami tej grupy. */
  gap: number;
}

/**
 * Grupy jednej fali wychodzą po kolei.
 * `delayAfter` to pauza po ostatniej sztuce, zanim ruszy kolejna fala.
 */
export interface WaveDef {
  groups: WaveGroup[];
  delayAfter: number;
}

export interface LevelDef {
  id: string;
  name: string;
  cols: number;
  rows: number;
  /** Kolejne, sąsiadujące bokiem pola. Pierwsze to wejście, ostatnie to baza. */
  path: Cell[];
  waves: WaveDef[];
  /** Drzewa na grubych polach planszy. Jedno drzewo zajmuje kwadrat 4×4 małych pól. */
  trees?: Cell[];
  /** Grube pole zamku. Brak oznacza koniec drogi. */
  castle?: Cell;
  /** Postawione obrazki z katalogu obiektów. */
  props?: Array<{ propId: string; c: number; r: number }>;
  startGold: number;
  lives: number;
}
