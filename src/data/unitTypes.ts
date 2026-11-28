export interface UnitDef {
  id: string;
  name: string;
  hp: number;
  /** Małe pola. 1 to jedna jednostka w rzędzie, 2 zajmuje dwa. */
  size: number;
  speed: number;
  reward: number;
  /** Pancerz fizyczny. */
  armor: number;
  /** Pancerz magiczny. */
  magicArmor: number;
  color: number;
  /** Data URL. Brak oznacza figurę rysowaną z koloru. */
  image?: string;
}
