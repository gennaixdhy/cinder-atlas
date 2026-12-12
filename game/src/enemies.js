// Enemy roster for the burning archipelago. Each enemy cycles a pattern of intents;
// the intent shown above its head is exactly what it will do after you end your turn.
// Intent kinds: attack, multi (several hits), block, buff, burn, weaken, summon-free tricks.

export const ENEMY_TYPES = {
  ash_crab: {
    name: 'Ash Crab', shape: 'crab', hue: 16, hp: [24, 30],
    pattern: [
      { kind: 'attack', value: 7 },
      { kind: 'block', value: 8 },
      { kind: 'attack', value: 10 },
    ],
  },
  cinder_wisp: {
    name: 'Cinder Wisp', shape: 'wisp', hue: 36, hp: [18, 24],
    pattern: [
      { kind: 'burn', value: 2 },
      { kind: 'attack', value: 6 },
      { kind: 'attack', value: 8 },
    ],
  },
  reef_brute: {
    name: 'Reef Brute', shape: 'brute', hue: 174, hp: [38, 46],
    pattern: [
      { kind: 'attack', value: 11 },
      { kind: 'buff', value: 2 },
      { kind: 'multi', value: 5, hits: 2 },
    ],
  },
  tide_witch: {
    name: 'Tide Witch', shape: 'witch', hue: 262, hp: [28, 34],
    pattern: [
      { kind: 'weaken', value: 1 },
      { kind: 'attack', value: 9 },
      { kind: 'block', value: 10 },
      { kind: 'attack', value: 12 },
    ],
  },
  lantern_eel: {
    name: 'Lantern Eel', shape: 'eel', hue: 52, hp: [26, 32],
    pattern: [
      { kind: 'multi', value: 4, hits: 3 },
      { kind: 'attack', value: 8 },
      { kind: 'buff', value: 1 },
    ],
  },
  chart_golem: {
    name: 'Chart Golem', shape: 'golem', hue: 96, hp: [48, 58],
    pattern: [
      { kind: 'block', value: 14 },
      { kind: 'attack', value: 14 },
      { kind: 'attack', value: 9 },
      { kind: 'buff', value: 3 },
    ],
  },
  storm_herald: {
    name: 'Storm Herald', shape: 'herald', hue: 220, hp: [42, 50],
    pattern: [
      { kind: 'attack', value: 10 },
      { kind: 'weaken', value: 2 },
      { kind: 'multi', value: 6, hits: 2 },
    ],
  },
  elite_ember_knight: {
    name: 'Ember Knight', shape: 'knight', hue: 6, hp: [78, 86], elite: true,
    pattern: [
      { kind: 'attack', value: 13 },
      { kind: 'block', value: 14 },
      { kind: 'multi', value: 7, hits: 2 },
      { kind: 'buff', value: 2 },
    ],
  },
  elite_drowned_oracle: {
    name: 'Drowned Oracle', shape: 'oracle', hue: 196, hp: [68, 76], elite: true,
    pattern: [
      { kind: 'burn', value: 3 },
      { kind: 'attack', value: 12 },
      { kind: 'weaken', value: 2 },
      { kind: 'multi', value: 5, hits: 3 },
    ],
  },
  boss_leviathan: {
    name: 'The Ashen Leviathan', shape: 'leviathan', hue: 10, hp: [150, 150], boss: true,
    pattern: [
      { kind: 'attack', value: 16 },
      { kind: 'burn', value: 3 },
      { kind: 'multi', value: 7, hits: 3 },
      { kind: 'buff', value: 3 },
      { kind: 'attack', value: 20 },
      { kind: 'block', value: 18 },
    ],
  },
};

const NORMAL_POOL = [
  'ash_crab', 'cinder_wisp', 'reef_brute', 'tide_witch',
  'lantern_eel', 'chart_golem', 'storm_herald',
];
const ELITE_POOL = ['elite_ember_knight', 'elite_drowned_oracle'];

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function spawnEnemy(typeId, rng, floor) {
  const def = ENEMY_TYPES[typeId];
  const scale = 1 + Math.max(0, floor - 1) * 0.07;
  const hp = Math.round((def.hp[0] + rng() * (def.hp[1] - def.hp[0])) * (def.boss ? 1 : scale));
  return {
    typeId,
    name: def.name,
    shape: def.shape,
    hue: def.hue,
    elite: Boolean(def.elite),
    boss: Boolean(def.boss),
    hp,
    maxHp: hp,
    block: 0,
    burn: 0,
    vulnerable: 0,
    weak: 0,
    strength: 0,
    patternIndex: Math.floor(rng() * def.pattern.length),
    flash: 0,
    shake: 0,
    dead: false,
    deathTimer: 0,
  };
}

export function currentIntent(enemy) {
  const def = ENEMY_TYPES[enemy.typeId];
  return def.pattern[enemy.patternIndex % def.pattern.length];
}

export function advanceIntent(enemy) {
  enemy.patternIndex += 1;
}

export function intentLabel(intent, enemy) {
  const bonus = enemy ? enemy.strength : 0;
  switch (intent.kind) {
    case 'attack': return { icon: 'sword', text: `Attack ${intent.value + bonus}`, color: '#ff7a59' };
    case 'multi': return { icon: 'swords', text: `Attack ${intent.value + bonus} x${intent.hits}`, color: '#ff5d47' };
    case 'block': return { icon: 'shield', text: `Block ${intent.value}`, color: '#57c7e8' };
    case 'buff': return { icon: 'arrow', text: `Strength +${intent.value}`, color: '#ffc857' };
    case 'burn': return { icon: 'flame', text: `Burn ${intent.value}`, color: '#ff9f43' };
    case 'weaken': return { icon: 'wave', text: `Weaken ${intent.value}`, color: '#b388ff' };
    default: return { icon: 'spark', text: '...', color: '#c8d6e2' };
  }
}

// Build the encounter for a map room: early floors are gentle, later floors pair up.
export function encounterFor(roomType, floor, rng) {
  if (roomType === 'boss') return [spawnEnemy('boss_leviathan', rng, floor)];
  if (roomType === 'elite') {
    const elite = spawnEnemy(pick(rng, ELITE_POOL), rng, floor);
    if (floor >= 5 && rng() < 0.6) return [elite, spawnEnemy(pick(rng, NORMAL_POOL), rng, floor)];
    return [elite];
  }
  if (floor <= 1) return [spawnEnemy(pick(rng, NORMAL_POOL.slice(0, 4)), rng, floor)];
  if (floor <= 3) {
    return rng() < 0.55
      ? [spawnEnemy(pick(rng, NORMAL_POOL), rng, floor), spawnEnemy(pick(rng, NORMAL_POOL), rng, floor)]
      : [spawnEnemy(pick(rng, NORMAL_POOL), rng, floor)];
  }
  const count = rng() < 0.35 ? 3 : 2;
  return Array.from({ length: count }, () => spawnEnemy(pick(rng, NORMAL_POOL), rng, floor));
}
