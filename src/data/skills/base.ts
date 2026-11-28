import type { SkillNodeDef } from './types';

/**
 * Wspólny pień każdej frakcji.
 * Zmiana tutaj wchodzi do krasnoludów, elfów i orków naraz.
 * Odnogi dokładają osobne pliki i dopinają się przez `requires`.
 */
export const skillBase: SkillNodeDef[] = [
  {
    id: 'core',
    name: 'Obóz',
    effect: 'Korzeń drzewa. Każda frakcja wyrasta stąd.',
    cost: 0,
    x: 0,
    y: 0,
    requires: [],
  },
  {
    id: 'aim',
    name: 'Cel',
    effect: 'Wieże pewniej biorą najbliższego wroga.',
    cost: 1,
    x: -0.75,
    y: -0.9,
    requires: ['core'],
  },
  {
    id: 'fire',
    name: 'Salwa',
    effect: 'Krótsza przerwa między strzałami.',
    cost: 1,
    x: 0.75,
    y: -0.9,
    requires: ['core'],
  },
  {
    id: 'sight',
    name: 'Widok',
    effect: 'Większy zasięg wież.',
    cost: 1,
    x: -1.25,
    y: -1.65,
    requires: ['aim'],
  },
  {
    id: 'focus',
    name: 'Skupienie',
    effect: 'Pierwsze trafienie w celu jest mocniejsze.',
    cost: 1,
    x: -0.28,
    y: -1.65,
    requires: ['aim'],
  },
  {
    id: 'pierce',
    name: 'Przebicie',
    effect: 'Pocisk leci dalej po pierwszym trafieniu.',
    cost: 1,
    x: 0.28,
    y: -1.65,
    requires: ['fire'],
  },
  {
    id: 'haste',
    name: 'Pośpiech',
    effect: 'Wieże szybciej biorą nowy cel.',
    cost: 1,
    x: 1.25,
    y: -1.65,
    requires: ['fire'],
  },
  {
    id: 'purse',
    name: 'Sakwa',
    effect: 'Więcej złota na starcie poziomu.',
    cost: 1,
    x: -1.45,
    y: 0.35,
    requires: ['core'],
  },
  {
    id: 'wall',
    name: 'Mur',
    effect: 'Baza znosi jedno trafienie więcej.',
    cost: 1,
    x: -0.8,
    y: 1.1,
    requires: ['core'],
  },
  {
    id: 'crew',
    name: 'Załoga',
    effect: 'Między falami baza odzyskuje jedno życie.',
    cost: 1,
    x: 0,
    y: 1.35,
    requires: ['core'],
  },
  {
    id: 'trap',
    name: 'Sidła',
    effect: 'Wrogowie zwalniają tuż przed bazą.',
    cost: 1,
    x: 0.8,
    y: 1.1,
    requires: ['core'],
  },
  {
    id: 'trade',
    name: 'Targ',
    effect: 'Sprzedaż wieży zwraca więcej złota.',
    cost: 1,
    x: 1.45,
    y: 0.35,
    requires: ['core'],
  },
];

/** Ile punktów gracz dostaje na frakcję, zanim dojdzie ich zdobywanie w grze. */
export const skillPointPool = 4;
