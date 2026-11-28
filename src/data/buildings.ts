export type BuildingTab = 'attack' | 'defense' | 'economy';

export interface BuildingDef {
  id: string;
  name: string;
  tab: BuildingTab;
  blurb: string;
  /** Koszt w złocie. */
  gold: number;
  /** Koszt w kamieniu. */
  stone: number;
  /** Ile limitu jedzenia zjada budynek. */
  food: number;
  /** O ile podnosi limit jedzenia. */
  foodCap: number;
  goldPerWave: number;
  stonePerWave: number;
  /** Bok zabudowy w małych polach. Droga ma 4 pola szerokości. */
  size: number;
  /** Zasięg w dużych polach. Jedno duże pole to 4 małe, czyli szerokość drogi. */
  range: number;
  damage: number;
  fireRate: number;
  slow: number;
  color: number;
}

export const buildings: BuildingDef[] = [
  {
    id: 'archer',
    name: 'Łucznicza',
    tab: 'attack',
    blurb: 'Szybkie strzały na średni dystans.',
    gold: 50,
    stone: 0,
    food: 2,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 4,
    range: 2.6,
    damage: 8,
    fireRate: 1.15,
    slow: 0,
    color: 0x7d9a78,
  },
  {
    id: 'cannon',
    name: 'Armata',
    tab: 'attack',
    blurb: 'Wolny, ciężki strzał. Chce kamienia.',
    gold: 90,
    stone: 15,
    food: 3,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 4,
    range: 2.1,
    damage: 26,
    fireRate: 0.4,
    slow: 0,
    color: 0xb08960,
  },
  {
    id: 'frost',
    name: 'Mróz',
    tab: 'attack',
    blurb: 'Słabsze trafienia, ale spowalnia.',
    gold: 70,
    stone: 0,
    food: 2,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 4,
    range: 2.3,
    damage: 5,
    fireRate: 0.75,
    slow: 0.35,
    color: 0x7f9eae,
  },
  {
    id: 'spikes',
    name: 'Kolce',
    tab: 'defense',
    blurb: 'Rani wrogów, którzy przejdą obok.',
    gold: 0,
    stone: 20,
    food: 1,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 2,
    range: 1.1,
    damage: 6,
    fireRate: 0,
    slow: 0,
    color: 0x8d4d3e,
  },
  {
    id: 'barricade',
    name: 'Barykada',
    tab: 'defense',
    blurb: 'Zwalnia przejście w pobliżu.',
    gold: 0,
    stone: 35,
    food: 2,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 2,
    range: 1.3,
    damage: 0,
    fireRate: 0,
    slow: 0.4,
    color: 0x6e5130,
  },
  {
    id: 'watch',
    name: 'Strażnica',
    tab: 'defense',
    blurb: 'Krótki ostrzał z muru.',
    gold: 30,
    stone: 25,
    food: 2,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 4,
    range: 1.8,
    damage: 10,
    fireRate: 0.6,
    slow: 0,
    color: 0xa68445,
  },
  {
    id: 'farm',
    name: 'Farma',
    tab: 'economy',
    blurb: 'Podnosi limit jedzenia o 8.',
    gold: 40,
    stone: 0,
    food: 0,
    foodCap: 8,
    goldPerWave: 0,
    stonePerWave: 0,
    size: 4,
    range: 0,
    damage: 0,
    fireRate: 0,
    slow: 0,
    color: 0x8e9a55,
  },
  {
    id: 'quarry',
    name: 'Kamieniołom',
    tab: 'economy',
    blurb: 'Co falę daje 5 kamienia.',
    gold: 55,
    stone: 0,
    food: 1,
    foodCap: 0,
    goldPerWave: 0,
    stonePerWave: 5,
    size: 4,
    range: 0,
    damage: 0,
    fireRate: 0,
    slow: 0,
    color: 0x9a9186,
  },
  {
    id: 'mint',
    name: 'Mennica',
    tab: 'economy',
    blurb: 'Co falę daje 50 złota.',
    gold: 100,
    stone: 0,
    food: 2,
    foodCap: 0,
    goldPerWave: 50,
    stonePerWave: 0,
    size: 4,
    range: 0,
    damage: 0,
    fireRate: 0,
    slow: 0,
    color: 0xe0b45a,
  },
];

export const buildingTabs: Array<{ id: BuildingTab; label: string }> = [
  { id: 'attack', label: 'Wieże' },
  { id: 'defense', label: 'Obrona' },
  { id: 'economy', label: 'Ekonomia' },
];

export function getBuilding(id: string): BuildingDef | undefined {
  return buildings.find((building) => building.id === id);
}

export function buildingsIn(tab: BuildingTab): BuildingDef[] {
  return buildings.filter((building) => building.tab === tab);
}

export function costLine(def: BuildingDef): string {
  const parts: string[] = [];
  if (def.gold > 0) parts.push(`${def.gold} zł`);
  if (def.stone > 0) parts.push(`${def.stone} kam.`);
  if (def.food > 0) parts.push(`${def.food} jedz.`);
  if (def.foodCap > 0) parts.push(`+${def.foodCap} limitu`);
  if (def.size > 1) parts.push(`${def.size}×${def.size}`);
  if (def.goldPerWave > 0) parts.push(`+${def.goldPerWave} zł/fala`);
  if (def.stonePerWave > 0) parts.push(`+${def.stonePerWave} kam./fala`);
  return parts.join(' · ');
}
