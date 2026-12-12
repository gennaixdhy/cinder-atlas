// Screenshot staging: ?shot=cover|map|reward|boss builds a deterministic,
// mid-run scene with the game's own rules so screenshots are real renders.
// Normal play never passes a shot parameter and is unaffected.

import { makeCard } from './cards.js';
import { ENEMY_TYPES } from './enemies.js';
import { findRoom } from './run-map.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return { shot: params.get('shot'), seed: params.get('seed') };
}

function stageHand(state, cardIds) {
  state.combat.hand = cardIds.map(([id, upgraded]) => makeCard(id, Boolean(upgraded)));
  const rest = Math.max(0, state.run.deck.length - cardIds.length);
  state.combat.drawPile = state.run.deck.slice(0, Math.max(0, rest - 3));
  state.combat.discardPile = state.run.deck.slice(Math.max(0, rest - 3), rest);
}

function forceIntent(enemy, kind) {
  const pattern = ENEMY_TYPES[enemy.typeId].pattern;
  const index = pattern.findIndex((intent) => intent.kind === kind);
  if (index >= 0) enemy.patternIndex = index;
}

export function applyShot(state, api, shot) {
  if (!shot) return false;
  api.newRun(20261212);
  state.bannerTimer = 0;
  state.toastTimer = 0;

  if (shot === 'title') {
    state.screen = 'title';
    return true;
  }
  if (shot === 'map') {
    // Sail a believable path up the first four floors, then show the chart.
    let current = null;
    for (let floor = 1; floor <= 4; floor += 1) {
      const row = state.run.map[floor - 1];
      const room = current
        ? findRoom(state.run.map, current.links[0])
        : row[1];
      room.visited = true;
      state.run.visitedPath.push(room.id);
      state.run.currentRoomId = room.id;
      state.run.floor = room.floor;
      current = room;
    }
    state.run.hp = 51;
    state.run.gold = 164;
    state.run.relics = ['brass_compass', 'ember_amulet', 'tide_pearl'];
    state.run.deck.push(makeCard('riptide_combo'), makeCard('furnace_heart'), makeCard('reef_wall', true));
    state.screen = 'map';
    return true;
  }
  if (shot === 'reward') {
    state.run.floor = 5;
    state.run.hp = 47;
    state.run.gold = 203;
    state.run.relics = ['brass_compass', 'storm_lantern'];
    state.reward = {
      title: 'ELITE SUNK!',
      gold: 64,
      relic: 'phoenix_quill',
      potion: 'fire_tonic',
      healed: 4,
      cards: [makeCard('leviathan_breath'), makeCard('perfect_chart', true), makeCard('iron_tide')],
    };
    state.screen = 'reward';
    return true;
  }
  if (shot === 'boss') {
    state.run.floor = 9;
    state.run.hp = 58;
    state.run.maxHp = 80;
    state.run.gold = 231;
    state.run.relics = ['brass_compass', 'ember_amulet', 'storm_lantern', 'phoenix_quill', 'anchor_charm'];
    state.run.potions = ['fire_tonic', 'swift_tonic'];
    state.run.deck.push(
      makeCard('leviathan_breath'), makeCard('riptide_combo', true),
      makeCard('perfect_chart'), makeCard('heavy_anchor'), makeCard('furnace_heart'),
    );
    const bossRoom = findRoom(state.run.map, 'boss');
    api.enterRoom(bossRoom);
    forceIntent(state.combat.enemies[0], 'multi');
    state.combat.enemies[0].hp = 104;
    state.combat.enemies[0].burn = 6;
    state.combat.enemies[0].vulnerable = 2;
    state.combat.block = 11;
    state.combat.strength = 2;
    state.combat.turn = 4;
    stageHand(state, [
      ['leviathan_breath'], ['riptide_combo', true], ['tide_guard', true],
      ['perfect_chart'], ['ember_slash', true],
    ]);
    state.bannerTimer = 0;
    return true;
  }
  // Default cover: a mid-run elite fight with everything on screen at once -
  // hand, energy, deck and discard counts, intents, relics and tonics.
  state.run.floor = 5;
  state.run.hp = 54;
  state.run.gold = 137;
  state.run.relics = ['brass_compass', 'ember_amulet', 'tide_pearl', 'storm_lantern'];
  state.run.potions = ['fire_tonic', 'guard_tonic'];
  state.run.deck.push(
    makeCard('twin_currents', true), makeCard('salt_burn'), makeCard('storm_ledger'),
    makeCard('flurry_of_sparks'), makeCard('second_wind'),
  );
  const eliteRoom = state.run.map[4].find((room) => room.type === 'elite') || state.run.map[4][1];
  eliteRoom.type = 'elite';
  api.enterRoom(eliteRoom);
  if (state.combat.enemies.length === 1) {
    // Add a companion so two intents compete for the player's plan.
    api.addCompanionEnemy();
  }
  forceIntent(state.combat.enemies[0], 'multi');
  if (state.combat.enemies[1]) forceIntent(state.combat.enemies[1], 'attack');
  state.combat.enemies[0].hp = Math.round(state.combat.enemies[0].maxHp * 0.62);
  state.combat.enemies[0].burn = 4;
  if (state.combat.enemies[1]) {
    state.combat.enemies[1].hp = Math.round(state.combat.enemies[1].maxHp * 0.8);
    state.combat.enemies[1].vulnerable = 2;
  }
  state.combat.block = 8;
  state.combat.strength = 1;
  state.combat.turn = 3;
  state.combat.energy = 3;
  stageHand(state, [
    ['twin_currents', true], ['salt_burn'], ['tide_guard'],
    ['flurry_of_sparks'], ['kindle'],
  ]);
  state.selectedCard = 0;
  state.bannerTimer = 0;
  return true;
}
