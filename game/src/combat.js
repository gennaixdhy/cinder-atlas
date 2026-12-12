// Combat rules: energy, drawing, playing cards, enemy intents and status effects.
// Rendering lives in render.js; this file only changes numbers and queues effects
// (floating damage text, particles, sounds) through helpers the main state provides.

import { cardDef } from './cards.js';
import { advanceIntent, currentIntent, encounterFor } from './enemies.js';

export const PLAYER_X = 240;
export const PLAYER_Y = 340;

export function shuffled(rng, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function startCombat(state, room) {
  const run = state.run;
  const combat = {
    roomType: room.type,
    floor: room.floor,
    enemies: encounterFor(room.type, room.floor, state.rng),
    drawPile: shuffled(state.rng, run.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    block: 0,
    strength: 0,
    weak: 0,
    burn: 0,
    powers: [],
    turn: 1,
    phase: 'player',
    over: null,
    overTimer: 0,
    actionQueue: [],
    actionTimer: 0,
    firstCardFree: run.relics.includes('phoenix_quill'),
    cardsPlayedThisTurn: 0,
  };
  state.combat = combat;
  if (run.relics.includes('ember_amulet')) combat.strength += 1;
  if (run.relics.includes('tide_pearl')) combat.block += 6;
  if (run.relics.includes('anchor_charm')) combat.block += 10;
  if (run.relics.includes('storm_lantern')) combat.energy += 1;
  const openingDraw = 5 + (run.relics.includes('brass_compass') ? 1 : 0);
  drawCards(state, openingDraw);
  state.banner = room.type === 'boss' ? 'THE ASHEN LEVIATHAN' : room.type === 'elite' ? 'ELITE BATTLE' : 'BATTLE';
  state.bannerTimer = 1.6;
  return combat;
}

export function drawCards(state, count) {
  const combat = state.combat;
  for (let i = 0; i < count; i += 1) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffled(state.rng, combat.discardPile);
      combat.discardPile = [];
      state.addFloater(120, 560, 'Deck reshuffled', '#9db4c8', 17);
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function effectiveCost(state, card) {
  const def = cardDef(card);
  if (def.unplayable) return 99;
  if (state.combat && state.combat.firstCardFree) return 0;
  return def.cost;
}

export function canPlay(state, card) {
  const combat = state.combat;
  if (!combat || combat.phase !== 'player' || combat.over) return false;
  return effectiveCost(state, card) <= combat.energy;
}

function damageEnemy(state, enemy, rawAmount, sourceLabel) {
  if (enemy.dead) return 0;
  let amount = rawAmount;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 0.18;
  enemy.shake = Math.min(10, 3 + dealt * 0.5);
  const label = blocked > 0 && dealt === 0 ? 'Blocked' : `-${dealt}`;
  state.addFloater(enemy.x || 900, (enemy.y || 360) - 120, label, dealt > 0 ? '#ffd166' : '#9db4c8', dealt >= 15 ? 40 : 30);
  if (blocked > 0 && dealt > 0) {
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 88, `${blocked} blocked`, '#57c7e8', 16);
  }
  state.burst(enemy.x || 900, enemy.y || 360, sourceLabel === 'burn' ? '#ff9f43' : '#ffb703', dealt > 0 ? 14 : 6);
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.deathTimer = 0.7;
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 160, 'SUNK!', '#7fe0a8', 34);
    state.sfx('sink');
    state.shakeScreen(6);
  }
  return dealt;
}

export function damagePlayer(state, rawAmount, attacker) {
  const combat = state.combat;
  let amount = rawAmount;
  if (attacker && attacker.weak > 0) amount = Math.floor(amount * 0.75);
  const blocked = Math.min(combat.block, amount);
  combat.block -= blocked;
  const dealt = amount - blocked;
  state.run.hp -= dealt;
  state.playerFlash = 0.22;
  state.addFloater(PLAYER_X, PLAYER_Y - 150, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? '#ff6b6b' : '#57c7e8', dealt >= 12 ? 38 : 29);
  state.burst(PLAYER_X, PLAYER_Y - 40, '#ff8a66', dealt > 0 ? 12 : 5);
  if (dealt > 0) {
    state.sfx('hurt');
    state.shakeScreen(Math.min(9, 3 + dealt * 0.4));
  } else {
    state.sfx('block');
  }
  if (state.run.hp <= 0) {
    state.run.hp = 0;
    combat.over = 'lost';
    combat.overTimer = 1.4;
  }
  return dealt;
}

function applyToEnemy(state, enemy, def) {
  if (def.burn) {
    enemy.burn += def.burn;
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 150, `Burn ${def.burn}`, '#ff9f43', 20);
  }
  if (def.vulnerable) {
    enemy.vulnerable += def.vulnerable;
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 150, `Vulnerable ${def.vulnerable}`, '#ffc857', 19);
  }
  if (def.weak) {
    enemy.weak += def.weak;
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 150, `Weak ${def.weak}`, '#b388ff', 19);
  }
}

export function playCard(state, handIndex, targetEnemy) {
  const combat = state.combat;
  const card = combat.hand[handIndex];
  if (!card || !canPlay(state, card)) return false;
  const def = cardDef(card);
  const living = combat.enemies.filter((enemy) => !enemy.dead);
  let target = targetEnemy && !targetEnemy.dead ? targetEnemy : living[0];
  if (def.target === 'enemy' && !target) return false;

  combat.energy -= effectiveCost(state, card);
  if (combat.firstCardFree) combat.firstCardFree = false;
  combat.hand.splice(handIndex, 1);
  combat.cardsPlayedThisTurn += 1;
  state.selectedCard = -1;
  state.lastPlayed = { card, def, timer: 0.55, targetX: target ? target.x : PLAYER_X, targetY: target ? target.y : PLAYER_Y };
  state.sfx(def.kind === 'attack' ? 'slash' : def.kind === 'power' ? 'power' : 'card');

  if (def.kind === 'attack') {
    const targets = def.target === 'all' ? living : [target];
    const hits = def.hits || 1;
    for (const victim of targets) {
      for (let hit = 0; hit < hits; hit += 1) {
        const weakPenalty = combat.weak > 0 ? 0.75 : 1;
        const amount = Math.floor((def.damage + combat.strength) * weakPenalty);
        damageEnemy(state, victim, amount, 'card');
      }
      applyToEnemy(state, victim, def);
    }
    state.shakeScreen(def.damage >= 14 ? 7 : 3);
  } else if (def.target === 'enemy' || def.target === 'all') {
    const targets = def.target === 'all' ? living : [target];
    for (const victim of targets) applyToEnemy(state, victim, def);
  }

  if (def.block) {
    combat.block += def.block;
    state.addFloater(PLAYER_X, PLAYER_Y - 150, `+${def.block} Block`, '#57c7e8', 24);
    state.sfx('block');
  }
  if (def.strength) {
    combat.strength += def.strength;
    state.addFloater(PLAYER_X, PLAYER_Y - 180, `+${def.strength} Strength`, '#ffc857', 24);
  }
  if (def.power && !combat.powers.includes(def.power)) {
    combat.powers.push(def.power);
    state.banner = def.name.toUpperCase();
    state.bannerTimer = 1.0;
  }
  if (def.heal) {
    const healed = Math.min(def.heal, state.run.maxHp - state.run.hp);
    state.run.hp += healed;
    state.addFloater(PLAYER_X, PLAYER_Y - 180, `+${healed} HP`, '#7fe0a8', 26);
    state.burst(PLAYER_X, PLAYER_Y - 60, '#7fe0a8', 16);
  }
  if (def.selfDamage) {
    state.run.hp = Math.max(1, state.run.hp - def.selfDamage);
    state.addFloater(PLAYER_X, PLAYER_Y - 120, `-${def.selfDamage}`, '#ff6b6b', 22);
  }
  if (def.energy) combat.energy += def.energy;
  if (def.draw) drawCards(state, def.draw);

  if (def.exhaust || def.kind === 'power') combat.exhaustPile.push(card);
  else combat.discardPile.push(card);

  checkVictory(state);
  return true;
}

export function usePotion(state, potionIndex) {
  const combat = state.combat;
  const potionId = state.run.potions[potionIndex];
  if (!potionId || !combat || combat.phase !== 'player' || combat.over) return false;
  state.run.potions.splice(potionIndex, 1);
  state.sfx('potion');
  if (potionId === 'fire_tonic') {
    for (const enemy of combat.enemies.filter((e) => !e.dead)) damageEnemy(state, enemy, 14, 'burn');
    state.shakeScreen(6);
  } else if (potionId === 'guard_tonic') {
    combat.block += 14;
    state.addFloater(PLAYER_X, PLAYER_Y - 150, '+14 Block', '#57c7e8', 26);
  } else if (potionId === 'swift_tonic') {
    combat.energy += 2;
    drawCards(state, 2);
    state.addFloater(PLAYER_X, PLAYER_Y - 150, '+2 Energy', '#7fe0a8', 26);
  }
  checkVictory(state);
  return true;
}

function checkVictory(state) {
  const combat = state.combat;
  if (combat && !combat.over && combat.enemies.every((enemy) => enemy.dead)) {
    combat.over = 'won';
    combat.overTimer = 1.25;
    state.banner = combat.roomType === 'boss' ? 'THE ATLAS IS YOURS' : 'VICTORY';
    state.bannerTimer = 1.4;
    state.sfx('victory');
  }
}

export function endPlayerTurn(state) {
  const combat = state.combat;
  if (!combat || combat.phase !== 'player' || combat.over) return;
  state.selectedCard = -1;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.phase = 'enemy';
  combat.actionQueue = combat.enemies.filter((enemy) => !enemy.dead);
  combat.actionTimer = 0.45;
  state.sfx('turn');
}

// One enemy acts: its shown intent happens, then burn ticks and statuses fade.
function enemyActs(state, enemy) {
  const combat = state.combat;
  if (enemy.dead || combat.over) return;
  enemy.block = 0;
  const intent = currentIntent(enemy);
  enemy.lunge = 0.35;
  if (intent.kind === 'attack') {
    damagePlayer(state, intent.value + enemy.strength, enemy);
  } else if (intent.kind === 'multi') {
    for (let hit = 0; hit < intent.hits; hit += 1) {
      damagePlayer(state, intent.value + enemy.strength, enemy);
      if (combat.over) break;
    }
  } else if (intent.kind === 'block') {
    enemy.block += intent.value;
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 140, `+${intent.value} Block`, '#57c7e8', 22);
    state.sfx('block');
  } else if (intent.kind === 'buff') {
    enemy.strength += intent.value;
    state.addFloater(enemy.x || 900, (enemy.y || 360) - 140, `Strength +${intent.value}`, '#ffc857', 22);
    state.sfx('power');
  } else if (intent.kind === 'burn') {
    combat.burn += intent.value;
    state.addFloater(PLAYER_X, PLAYER_Y - 170, `Burn ${intent.value}`, '#ff9f43', 24);
    state.sfx('burn');
  } else if (intent.kind === 'weaken') {
    combat.weak += intent.value;
    state.addFloater(PLAYER_X, PLAYER_Y - 170, `Weak ${intent.value}`, '#b388ff', 24);
    state.sfx('debuff');
  }
  advanceIntent(enemy);
  if (enemy.burn > 0 && !enemy.dead) {
    damageEnemy(state, enemy, enemy.burn, 'burn');
    enemy.burn = Math.max(0, enemy.burn - 1);
  }
  if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
  if (enemy.weak > 0) enemy.weak -= 1;
  checkVictory(state);
}

function startPlayerTurn(state) {
  const combat = state.combat;
  combat.turn += 1;
  combat.phase = 'player';
  combat.energy = combat.maxEnergy;
  combat.cardsPlayedThisTurn = 0;
  if (!combat.powers.includes('irontide')) combat.block = 0;
  if (combat.burn > 0) {
    const tick = combat.burn;
    combat.burn = Math.max(0, combat.burn - 1);
    state.run.hp = Math.max(0, state.run.hp - tick);
    state.addFloater(PLAYER_X, PLAYER_Y - 170, `Burn -${tick}`, '#ff9f43', 26);
    if (state.run.hp <= 0) {
      combat.over = 'lost';
      combat.overTimer = 1.4;
      return;
    }
  }
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.powers.includes('furnace')) {
    for (const enemy of combat.enemies.filter((e) => !e.dead)) {
      enemy.burn += 2;
      state.addFloater(enemy.x || 900, (enemy.y || 360) - 150, 'Burn 2', '#ff9f43', 19);
    }
  }
  drawCards(state, 5 + (combat.powers.includes('storm') ? 1 : 0));
  state.banner = `TURN ${combat.turn}`;
  state.bannerTimer = 0.8;
}

// Advance the enemy phase one action at a time so intents land with weight.
export function updateCombat(state, dt) {
  const combat = state.combat;
  if (!combat) return;
  if (combat.over) {
    combat.overTimer -= dt;
    if (combat.overTimer <= 0 && !combat.settled) {
      combat.settled = true;
      state.onCombatSettled(combat.over);
    }
    return;
  }
  if (combat.phase !== 'enemy') return;
  combat.actionTimer -= dt;
  if (combat.actionTimer > 0) return;
  const next = combat.actionQueue.shift();
  if (next) {
    enemyActs(state, next);
    combat.actionTimer = 0.62;
  } else if (!combat.over) {
    startPlayerTurn(state);
  }
}
