/** Jeden węzeł drzewka. Pozycje są umowne: 0 to środek, mniejsze `y` jest wyżej. */
export interface SkillNodeDef {
  id: string;
  name: string;
  /** Co da umiejętność, gdy dojdzie walka. Na razie tylko opis. */
  effect: string;
  /** Koszt w punktach. Pień płaci punktami ogólnymi, odnoga punktami frakcji. */
  cost: number;
  /** Puste: pień jest ogólny, odnoga jest frakcyjna. */
  pool?: 'general' | 'faction';
  x: number;
  y: number;
  /** Węzły, które trzeba już mieć. Odnoga dopina się tu do pnia albo do wcześniejszego swojego węzła. */
  requires: string[];
}
