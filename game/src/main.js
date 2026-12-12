// Cinder Atlas entry point: owns the run state, input and screen flow.
// Rules live in combat.js, drawing in render.js, content in cards/enemies/run-map.

import {
  CARD_LIBRARY, POTIONS, RELICS, REWARD_POOL, STARTER_DECK, cardDef, makeCard,
} from './cards.js';
import { spawnEnemy } from './enemies.js';
import { findRoom, generateRunMap } from './run-map.js';
import { endPlayerTurn, playCard, startCombat, updateCombat, usePotion } from './combat.js';
import { VIEW_H, VIEW_W, renderGame } from './render.js';
import { playSfx, startMusic, toggleMute } from './audio.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function mulberry32(seed) {
  let value = seed >>> 0;
  return function next() {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const state = {
  screen: 'title',
  time: 0,
  mouse: { x: -100, y: -100 },
  zones: [],
  rng: mulberry32(Date.now() % 2147483647),
  run: null,
  combat: null,
  reward: null,
  shop: null,
  choice: null,
  runStats: { floors: 0, battlesWon: 0, cardsDrafted: 0 },
  selectedCard: -1,
  hoverCard: -1,
  deckOpen: false,
  helpOpen: false,
  mutedFlag: false,
  banner: '',
  bannerTimer: 0,
  toast: '',
  toastTimer: 0,
  message: '',
  shake: 0,
  playerFlash: 0,
  lastPlayed: null,
  floaters: [],
  particles: [],
  ambient: Array.from({ length: 42 }, (_, i) => ({
    x: (i * 173) % VIEW_W,
    y: 90 + ((i * 97) % 430),
    speed: 9 + (i % 5) * 4,
    size: 1.4 + (i % 3),
    phase: i * 1.37,
  })),
  sfx: (name) => playSfx(name),
  addFloater(x, y, textValue, color, size = 24) {
    this.floaters.push({ x, y, text: textValue, color, size, life: 1.15, vy: -46 });
  },
  burst(x, y, color, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 170;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 2 + Math.random() * 4,
        color,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
      });
    }
  },
  shakeScreen(amount) {
    this.shake = Math.max(this.shake, amount);
  },
  onCombatSettled(result) {
    settleCombat(result);
  },
};

function toast(message) {
  state.toast = message;
  state.toastTimer = 2.4;
}

function newRun(seed) {
  if (seed !== undefined) state.rng = mulberry32(seed);
  state.run = {
    hp: 72,
    maxHp: 72,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    potions: ['guard_tonic'],
    floor: 1,
    map: generateRunMap(state.rng),
    currentRoomId: null,
    visitedPath: [],
  };
  state.runStats = { floors: 0, battlesWon: 0, cardsDrafted: 0 };
  state.combat = null;
  state.reward = null;
  state.shop = null;
  state.choice = null;
  state.selectedCard = -1;
  state.deckOpen = false;
  state.screen = 'map';
}

function randomRelic() {
  const owned = new Set(state.run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  if (!pool.length) return null;
  return pool[Math.floor(state.rng() * pool.length)];
}

function draftChoices(count = 3, rareBoost = 0) {
  const picks = [];
  const used = new Set();
  while (picks.length < count) {
    const roll = state.rng();
    const wanted = roll < 0.10 + rareBoost ? 'rare' : roll < 0.42 + rareBoost ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARD_LIBRARY[id].rarity === wanted && !used.has(id));
    const fallback = REWARD_POOL.filter((id) => !used.has(id));
    const source = pool.length ? pool : fallback;
    const id = source[Math.floor(state.rng() * source.length)];
    used.add(id);
    picks.push(makeCard(id, state.rng() < 0.12));
  }
  return picks;
}

function enterRoom(room) {
  const run = state.run;
  room.visited = true;
  run.currentRoomId = room.id;
  run.floor = room.floor;
  if (!run.visitedPath.includes(room.id)) run.visitedPath.push(room.id);
  state.runStats.floors = Math.max(state.runStats.floors, room.floor);
  state.message = '';
  state.selectedCard = -1;

  if (room.type === 'battle' || room.type === 'elite' || room.type === 'boss') {
    startCombat(state, room);
    state.screen = 'combat';
    return;
  }
  if (room.type === 'rest') {
    const healAmount = Math.round(run.maxHp * 0.3);
    state.choice = {
      title: 'A QUIET HARBOUR',
      body: 'Lanterns sway over still water. Rest, or spend the calm sharpening one card in your deck.',
      options: [
        {
          label: `Rest (+${healAmount} HP)`, icon: 'lantern', color: '#7fe0a8',
          detail: `Heal ${healAmount} HP, up to your maximum of ${run.maxHp}.`,
        },
        {
          label: 'Upgrade a card', icon: 'spark', color: '#ffd166',
          detail: 'Pick one card below; it gains its stronger + form for the rest of the run.',
        },
      ],
      onPick(index) {
        if (index === 0) {
          run.hp = Math.min(run.maxHp, run.hp + healAmount);
          playSfx('potion');
          state.screen = 'map';
        } else {
          showUpgradeChoices();
        }
      },
    };
    state.screen = 'choice';
    return;
  }
  if (room.type === 'shop') {
    openShop();
    return;
  }
  if (room.type === 'treasure') {
    const relic = randomRelic();
    const gold = 55 + Math.floor(state.rng() * 40);
    run.gold += gold;
    if (relic) run.relics.push(relic);
    state.reward = {
      title: 'SUNKEN TREASURE',
      gold,
      relic,
      potion: null,
      healed: 0,
      cards: draftChoices(3, 0.08),
    };
    playSfx('coin');
    state.screen = 'reward';
    return;
  }
  // Shrine: a real trade, never a free lunch.
  state.choice = {
    title: 'SHRINE OF THE FIRST CHART',
    body: 'An old cartographer carved three prices into the stone. Choose one, or sail away unchanged.',
    options: [
      {
        label: 'Blessing of Tides', icon: 'wave', color: '#57c7e8',
        detail: 'Gain 8 max HP and heal 8 HP.',
      },
      {
        label: 'Page of Embers', icon: 'flame', color: '#ff9f43',
        detail: 'Draft a card with a much better chance of a rare.',
      },
      {
        label: 'Ashen Bargain', icon: 'skull', color: '#ff5d47',
        detail: 'Gain a relic, but Ashen Regret (unplayable) joins your deck.',
      },
      {
        label: 'Sail Away', icon: 'compass', color: '#9db4c8',
        detail: 'Leave the shrine exactly as you arrived.',
      },
    ],
    onPick(index) {
      if (index === 0) {
        run.maxHp += 8;
        run.hp = Math.min(run.maxHp, run.hp + 8);
        playSfx('power');
        state.screen = 'map';
      } else if (index === 1) {
        state.reward = {
          title: 'PAGE OF EMBERS', gold: 0, relic: null, potion: null, healed: 0,
          cards: draftChoices(3, 0.35),
        };
        state.screen = 'reward';
      } else if (index === 2) {
        const relic = randomRelic();
        if (relic) run.relics.push(relic);
        run.deck.push(makeCard('curse_ash'));
        toast(relic ? `${RELICS[relic].name} gained - and a curse` : 'Only the curse remains');
        playSfx('debuff');
        state.screen = 'map';
      } else {
        state.screen = 'map';
      }
    },
  };
  state.screen = 'choice';
}

function showUpgradeChoices() {
  const candidates = state.run.deck
    .map((card, deckIndex) => ({ card, deckIndex }))
    .filter((entry) => !entry.card.upgraded && cardDef(entry.card).rarity !== 'curse')
    .slice(0, 6);
  state.choice = {
    title: 'UPGRADE A CARD',
    body: candidates.length
      ? 'The harbour smith works by lantern light. Choose the card that carries your run.'
      : 'Every card is already upgraded. The smith shrugs and pours tea.',
    options: candidates.length ? [] : [{
      label: 'Sail On', icon: 'compass', color: '#9db4c8', detail: 'Back to the chart.',
    }],
    cardChoices: candidates,
    cardAction: 'upgrade-card',
    onPick() { state.screen = 'map'; },
  };
  state.screen = 'choice';
}

function openShop() {
  const priceFor = (card) => {
    const rarity = cardDef(card).rarity;
    const base = rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 55;
    return base + Math.floor(state.rng() * 26);
  };
  state.shop = {
    cards: draftChoices(3, 0.05).map((card) => ({ card, price: priceFor(card), sold: false })),
    relic: randomRelic(),
    relicPrice: 160 + Math.floor(state.rng() * 40),
    relicSold: false,
    removePrice: 75,
    removed: false,
  };
  state.screen = 'shop';
}

function settleCombat(result) {
  const combat = state.combat;
  if (result === 'lost') {
    playSfx('defeat');
    state.screen = 'defeat';
    return;
  }
  state.runStats.battlesWon += 1;
  if (combat.roomType === 'boss') {
    state.screen = 'victory';
    return;
  }
  let gold = combat.roomType === 'elite'
    ? 55 + Math.floor(state.rng() * 35)
    : 18 + Math.floor(state.rng() * 22) + combat.floor * 2;
  if (state.run.relics.includes('gilded_atlas')) gold = Math.round(gold * 1.25);
  state.run.gold += gold;
  let healed = 0;
  if (state.run.relics.includes('reef_boots')) {
    healed = Math.min(4, state.run.maxHp - state.run.hp);
    state.run.hp += healed;
  }
  let relic = null;
  if (combat.roomType === 'elite') {
    relic = randomRelic();
    if (relic) state.run.relics.push(relic);
  }
  let potion = null;
  if (state.rng() < 0.38 && state.run.potions.length < 3) {
    const pool = Object.keys(POTIONS);
    potion = pool[Math.floor(state.rng() * pool.length)];
    state.run.potions.push(potion);
  }
  state.reward = {
    title: combat.roomType === 'elite' ? 'ELITE SUNK!' : 'VICTORY',
    gold,
    relic,
    potion,
    healed,
    cards: draftChoices(3, combat.roomType === 'elite' ? 0.14 : 0),
  };
  playSfx('coin');
  state.screen = 'reward';
}

function leaveToMap() {
  state.reward = null;
  state.shop = null;
  state.choice = null;
  state.screen = 'map';
}

function handleAction(action, data) {
  startMusic();
  if (action === 'start-run') {
    state.rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) % 2147483647);
    newRun();
    playSfx('power');
    toast('Chart a course: pick a glowing room');
  } else if (action === 'toggle-help') {
    state.helpOpen = !state.helpOpen;
    playSfx('click');
  } else if (action === 'toggle-deck') {
    state.deckOpen = !state.deckOpen;
    playSfx('click');
  } else if (action === 'relic-info') {
    const relic = RELICS[data];
    toast(`${relic.name}: ${relic.text}`);
  } else if (action === 'room') {
    playSfx('card');
    enterRoom(data);
  } else if (action === 'card') {
    clickCard(data);
  } else if (action === 'enemy') {
    if (state.selectedCard >= 0) {
      playCard(state, state.selectedCard, data);
    }
  } else if (action === 'end-turn') {
    endPlayerTurn(state);
  } else if (action === 'potion') {
    usePotion(state, data);
  } else if (action === 'draft-card') {
    const card = state.reward.cards[data];
    state.run.deck.push(card);
    state.runStats.cardsDrafted += 1;
    toast(`${cardDef(card).name} added to your deck (${state.run.deck.length} cards)`);
    playSfx('card');
    leaveToMap();
  } else if (action === 'skip-card') {
    toast('Deck stays lean');
    leaveToMap();
  } else if (action === 'buy-card') {
    const offer = state.shop.cards[data];
    if (state.run.gold < offer.price) {
      state.message = 'Not enough gold for that card.';
      playSfx('debuff');
    } else {
      state.run.gold -= offer.price;
      offer.sold = true;
      state.run.deck.push(offer.card);
      state.runStats.cardsDrafted += 1;
      state.message = `${cardDef(offer.card).name} added to your deck.`;
      playSfx('coin');
    }
  } else if (action === 'buy-relic') {
    if (state.run.gold < state.shop.relicPrice) {
      state.message = 'Not enough gold for that relic.';
      playSfx('debuff');
    } else {
      state.run.gold -= state.shop.relicPrice;
      state.run.relics.push(state.shop.relic);
      state.message = `${RELICS[state.shop.relic].name} is yours.`;
      state.shop.relicSold = true;
      playSfx('coin');
    }
  } else if (action === 'remove-card-start') {
    if (state.run.gold < state.shop.removePrice) {
      state.message = 'Not enough gold to burn a card.';
      playSfx('debuff');
    } else {
      state.choice = {
        title: 'BURN A CARD',
        body: `For ${state.shop.removePrice} gold the market burns one card out of your deck forever. A thinner deck draws its best cards more often.`,
        options: [{ label: 'Keep My Deck', icon: 'compass', color: '#9db4c8', detail: 'Back to the market, gold unspent.' }],
        cardChoices: state.run.deck.slice(0, 6).map((card, deckIndex) => ({ card, deckIndex })),
        cardAction: 'remove-card',
        onPick() { state.screen = 'shop'; },
      };
      state.screen = 'choice';
    }
  } else if (action === 'remove-card') {
    const removed = state.run.deck.splice(data, 1)[0];
    state.run.gold -= state.shop.removePrice;
    state.shop.removed = true;
    state.message = `${cardDef(removed).name} burned. Deck: ${state.run.deck.length} cards.`;
    playSfx('burn');
    state.screen = 'shop';
  } else if (action === 'upgrade-card') {
    const card = state.run.deck[data];
    if (card) card.upgraded = true;
    toast(`${cardDef(card).name} upgraded`);
    playSfx('power');
    leaveToMap();
  } else if (action === 'choice') {
    playSfx('click');
    state.choice.onPick(data);
  } else if (action === 'leave-room') {
    leaveToMap();
  }
}

function clickCard(handIndex) {
  const combat = state.combat;
  if (!combat || combat.phase !== 'player' || combat.over) return;
  const card = combat.hand[handIndex];
  if (!card) return;
  const def = cardDef(card);
  if (def.unplayable) {
    toast('Ashen Regret cannot be played');
    playSfx('debuff');
    return;
  }
  if (def.target === 'enemy') {
    if (state.selectedCard === handIndex) {
      const first = combat.enemies.find((enemy) => !enemy.dead);
      playCard(state, handIndex, first);
    } else {
      state.selectedCard = handIndex;
      playSfx('click');
    }
    return;
  }
  playCard(state, handIndex, null);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  state.mouse = canvasPoint(event);
  const cardZones = state.zones.filter((zone) => zone.action === 'card');
  let hovered = -1;
  for (const zone of cardZones) {
    if (state.mouse.x >= zone.x && state.mouse.x <= zone.x + zone.w
      && state.mouse.y >= zone.y && state.mouse.y <= zone.y + zone.h) {
      hovered = zone.data;
    }
  }
  state.hoverCard = hovered;
});

canvas.addEventListener('click', (event) => {
  const point = canvasPoint(event);
  state.mouse = point;
  const hits = state.zones
    .filter((zone) => point.x >= zone.x && point.x <= zone.x + zone.w
      && point.y >= zone.y && point.y <= zone.y + zone.h)
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));
  if (hits.length) handleAction(hits[0].action, hits[0].data);
  else if (state.selectedCard >= 0) state.selectedCard = -1;
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    state.mutedFlag = toggleMute();
    toast(state.mutedFlag ? 'Sound off' : 'Sound on');
    return;
  }
  if (key === 'd' && state.screen !== 'title') {
    state.deckOpen = !state.deckOpen;
    return;
  }
  if (key === 'escape') {
    state.deckOpen = false;
    state.helpOpen = false;
    state.selectedCard = -1;
    return;
  }
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    event.preventDefault();
    handleAction('start-run');
    return;
  }
  if (state.screen !== 'combat' || state.deckOpen) return;
  if (key === ' ' || key === 'e') {
    event.preventDefault();
    endPlayerTurn(state);
    return;
  }
  const number = Number.parseInt(key, 10);
  if (number >= 1 && number <= 9) {
    const handIndex = number - 1;
    const card = state.combat.hand[handIndex];
    if (!card) return;
    const def = cardDef(card);
    if (def.target === 'enemy') {
      const first = state.combat.enemies.find((enemy) => !enemy.dead);
      playCard(state, handIndex, first);
    } else {
      clickCard(handIndex);
    }
  }
});

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 26);
  state.playerFlash = Math.max(0, state.playerFlash - dt);
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  state.toastTimer = Math.max(0, state.toastTimer - dt);
  if (state.lastPlayed) state.lastPlayed.timer -= dt;
  for (const floater of state.floaters) {
    floater.y += floater.vy * dt;
    floater.vy *= 0.92;
    floater.life -= dt;
  }
  state.floaters = state.floaters.filter((floater) => floater.life > 0);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  if (state.combat) {
    for (const enemy of state.combat.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt);
      enemy.shake = Math.max(0, enemy.shake - dt * 30);
      enemy.lunge = Math.max(0, (enemy.lunge || 0) - dt);
      if (enemy.dead) enemy.deathTimer -= dt;
    }
    if (state.screen === 'combat') updateCombat(state, dt);
  }
  renderGame(ctx, state);
  requestAnimationFrame(frame);
}

// Boot: a fresh run waits behind the title so the top bar data always exists.
newRun(20261212);
state.screen = 'title';
const { shot } = shotFromUrl();
if (shot) {
  applyShot(state, {
    newRun,
    enterRoom,
    addCompanionEnemy() {
      state.combat.enemies.push(spawnEnemy('lantern_eel', state.rng, 5));
    },
  }, shot);
}
requestAnimationFrame(frame);
