import { campaignNodes } from './campaignMap';
import { enemies } from './enemies';
import { factions, type FactionId } from './factions';
import { levels } from './levels';
import { skillBase, skillBranches } from './skills';
import { buildings } from './buildings';

function uniqueIds(ids: string[], label: string, problems: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) problems.push(`${label}: powtórzone id „${id}”`);
    seen.add(id);
  }
}

/** Sprawdza spójność katalogów, zanim gra w ogóle wstanie. */
export function validateContent(): void {
  const problems: string[] = [];
  uniqueIds(
    buildings.map((building) => building.id),
    'budynki',
    problems,
  );
  const tabs = new Set(['attack', 'defense', 'economy']);
  let growsFood = false;
  let minesStone = false;
  let mintsGold = false;
  for (const building of buildings) {
    if (!tabs.has(building.tab)) problems.push(`budynki: „${building.id}” ma złą zakładkę`);
    if (building.gold < 0 || building.stone < 0 || building.food < 0 || building.foodCap < 0 || building.size < 1) {
      problems.push(`budynki: „${building.id}” ma ujemny koszt`);
    }
    if (building.foodCap > 0) growsFood = true;
    if (building.stonePerWave > 0) minesStone = true;
    if (building.goldPerWave > 0) mintsGold = true;
  }
  if (!growsFood) problems.push('budynki: brak budynku, który podnosi limit jedzenia');
  if (!minesStone) problems.push('budynki: brak budynku, który wydobywa kamień');
  if (!mintsGold) problems.push('budynki: brak budynku, który daje złoto co falę');
  uniqueIds(
    enemies.map((enemy) => enemy.id),
    'wrogowie',
    problems,
  );

  const enemyIds = new Set(enemies.map((enemy) => enemy.id));

  for (const level of levels) {
    if (level.path.length < 2) {
      problems.push(`${level.id}: ścieżka musi mieć wejście i bazę`);
    }

    const seen = new Set<string>();
    for (const cell of level.path) {
      const key = `${cell.c},${cell.r}`;
      if (seen.has(key)) problems.push(`${level.id}: pole ${key} jest na ścieżce dwa razy`);
      seen.add(key);
      if (cell.c < 0 || cell.r < 0 || cell.c >= level.cols || cell.r >= level.rows) {
        problems.push(`${level.id}: pole ${key} wychodzi poza planszę`);
      }
    }

    for (let index = 1; index < level.path.length; index += 1) {
      const previous = level.path[index - 1];
      const current = level.path[index];
      const steps = Math.abs(current.c - previous.c) + Math.abs(current.r - previous.r);
      if (steps !== 1) {
        problems.push(
          `${level.id}: przerwa między ${previous.c},${previous.r} a ${current.c},${current.r}`,
        );
      }
    }

    level.waves.forEach((wave, waveIndex) => {
      if (wave.groups.length === 0) {
        problems.push(`${level.id}: fala ${waveIndex + 1} jest pusta`);
      }
      for (const group of wave.groups) {
        if (!enemyIds.has(group.enemyId)) {
          problems.push(`${level.id}: fala ${waveIndex + 1} woła nieznanego wroga „${group.enemyId}”`);
        }
        if (group.count < 1 || group.gap <= 0) {
          problems.push(`${level.id}: fala ${waveIndex + 1} ma złą grupę „${group.enemyId}”`);
        }
      }
    });
  }

  const levelIds = new Set(levels.map((level) => level.id));
  const missionIds = new Set(campaignNodes.map((node) => node.id));
  uniqueIds(
    campaignNodes.map((node) => node.id),
    'mapa',
    problems,
  );
  for (const node of campaignNodes) {
    if (!levelIds.has(node.levelId)) {
      problems.push(`mapa: punkt „${node.id}” wskazuje nieznany poziom „${node.levelId}”`);
    }
    if (node.requires && !missionIds.has(node.requires)) {
      problems.push(`mapa: punkt „${node.id}” wymaga nieznanego „${node.requires}”`);
    }
    if (node.x < 0 || node.x > 1 || node.y < 0 || node.y > 1) {
      problems.push(`mapa: punkt „${node.id}” leży poza szkicem`);
    }
  }

  uniqueIds(
    skillBase.map((node) => node.id),
    'pień umiejętności',
    problems,
  );
  const baseIds = new Set(skillBase.map((node) => node.id));
  if (!baseIds.has('core')) problems.push('pień umiejętności: brak węzła core');
  for (const node of skillBase) {
    for (const parent of node.requires) {
      if (!baseIds.has(parent)) {
        problems.push(`pień umiejętności: „${node.id}” wymaga nieznanego „${parent}”`);
      }
    }
  }

  const seenBranchIds = new Set<string>();
  for (const faction of factions) {
    checkBranch(faction.id, baseIds, seenBranchIds, problems);
  }

  if (problems.length > 0) {
    throw new Error(`Błędne dane gry:\n${problems.join('\n')}`);
  }
}

function checkBranch(
  faction: FactionId,
  baseIds: Set<string>,
  seenBranchIds: Set<string>,
  problems: string[],
) {
  const branch = skillBranches[faction];
  const treeIds = new Set<string>(baseIds);
  let touchesTrunk = false;

  for (const node of branch) {
    if (baseIds.has(node.id)) {
      problems.push(`${faction}: odnoga używa id pnia „${node.id}”`);
    }
    if (seenBranchIds.has(node.id)) {
      problems.push(`${faction}: powtórzone id odnogi „${node.id}”`);
    }
    seenBranchIds.add(node.id);
    treeIds.add(node.id);
    if (node.requires.some((parent) => baseIds.has(parent))) touchesTrunk = true;
  }

  if (!touchesTrunk) problems.push(`${faction}: odnoga nie dotyka pnia`);

  for (const node of branch) {
    if (node.requires.length === 0) {
      problems.push(`${faction}: „${node.id}” nie jest do niczego dopięty`);
    }
    for (const parent of node.requires) {
      if (!treeIds.has(parent)) {
        problems.push(`${faction}: „${node.id}” wymaga nieznanego „${parent}”`);
      }
    }
  }
}
