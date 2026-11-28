export type FactionId = 'dwarf' | 'elf' | 'orc';

export interface FactionDef {
  id: FactionId;
  name: string;
  motto: string;
  /** Kolor herbu i obwódki. */
  color: number;
  /** Tło kolumny wyboru. */
  ink: number;
  inkHover: number;
}

export const factions: FactionDef[] = [
  {
    id: 'dwarf',
    name: 'Krasnoludy',
    motto: 'Kamień, kuźnia i mur.',
    color: 0xc4a574,
    ink: 0x4e382c,
    inkHover: 0x624838,
  },
  {
    id: 'elf',
    name: 'Elfy',
    motto: 'Cichy łuk, głęboki las.',
    color: 0x8fbf8a,
    ink: 0x1e4634,
    inkHover: 0x275c44,
  },
  {
    id: 'orc',
    name: 'Orki',
    motto: 'Kieł, bęben i ogień.',
    color: 0xd4844a,
    ink: 0x4a2c22,
    inkHover: 0x5e3a2c,
  },
];

export function getFaction(id: FactionId | null): FactionDef | undefined {
  return factions.find((faction) => faction.id === id);
}
