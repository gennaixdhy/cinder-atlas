// Cinder Atlas card library: every card the cartographer can chart into a deck.
// A card definition is plain data; combat.js reads the effect fields and applies them.
// Fields: cost, kind (attack/skill/power), target (enemy/all/self/none), damage, hits,
// block, draw, energy, burn, vulnerable, weak, strength, heal, exhaust, retainBlock.

export const CARD_LIBRARY = {
  ember_slash: {
    name: 'Ember Slash', cost: 1, kind: 'attack', target: 'enemy', rarity: 'starter',
    art: 'slash', hue: 18, damage: 6,
    text: 'Deal 6 damage.',
    upgraded: { damage: 9, text: 'Deal 9 damage.' },
  },
  tide_guard: {
    name: 'Tide Guard', cost: 1, kind: 'skill', target: 'self', rarity: 'starter',
    art: 'wave', hue: 199, block: 5,
    text: 'Gain 5 Block.',
    upgraded: { block: 8, text: 'Gain 8 Block.' },
  },
  kindle: {
    name: 'Kindle', cost: 0, kind: 'skill', target: 'self', rarity: 'starter',
    art: 'spark', hue: 38, draw: 1, energy: 1, exhaust: true,
    text: 'Gain 1 Energy. Draw 1 card. Exhaust.',
    upgraded: { draw: 2, text: 'Gain 1 Energy. Draw 2 cards. Exhaust.' },
  },
  chart_wind: {
    name: 'Chart the Wind', cost: 1, kind: 'skill', target: 'self', rarity: 'starter',
    art: 'compass', hue: 160, draw: 2,
    text: 'Draw 2 cards.',
    upgraded: { cost: 0, text: 'Draw 2 cards.' },
  },
  twin_currents: {
    name: 'Twin Currents', cost: 1, kind: 'attack', target: 'enemy', rarity: 'common',
    art: 'wave', hue: 205, damage: 4, hits: 2,
    text: 'Deal 4 damage twice.',
    upgraded: { damage: 6, text: 'Deal 6 damage twice.' },
  },
  cinder_dart: {
    name: 'Cinder Dart', cost: 0, kind: 'attack', target: 'enemy', rarity: 'common',
    art: 'spark', hue: 24, damage: 4,
    text: 'Deal 4 damage.',
    upgraded: { damage: 7, text: 'Deal 7 damage.' },
  },
  reef_wall: {
    name: 'Reef Wall', cost: 2, kind: 'skill', target: 'self', rarity: 'common',
    art: 'reef', hue: 174, block: 13,
    text: 'Gain 13 Block.',
    upgraded: { block: 18, text: 'Gain 18 Block.' },
  },
  salt_burn: {
    name: 'Salt Burn', cost: 1, kind: 'attack', target: 'enemy', rarity: 'common',
    art: 'flame', hue: 12, damage: 5, burn: 3,
    text: 'Deal 5 damage. Apply 3 Burn.',
    upgraded: { damage: 7, burn: 5, text: 'Deal 7 damage. Apply 5 Burn.' },
  },
  undertow: {
    name: 'Undertow', cost: 1, kind: 'skill', target: 'enemy', rarity: 'common',
    art: 'wave', hue: 222, weak: 2, draw: 1,
    text: 'Apply 2 Weak. Draw 1 card.',
    upgraded: { weak: 3, text: 'Apply 3 Weak. Draw 1 card.' },
  },
  exposed_reef: {
    name: 'Exposed Reef', cost: 1, kind: 'skill', target: 'enemy', rarity: 'common',
    art: 'reef', hue: 46, vulnerable: 2,
    text: 'Apply 2 Vulnerable.',
    upgraded: { vulnerable: 3, cost: 0, text: 'Apply 3 Vulnerable.' },
  },
  lantern_oil: {
    name: 'Lantern Oil', cost: 1, kind: 'skill', target: 'all', rarity: 'common',
    art: 'lantern', hue: 42, burn: 4,
    text: 'Apply 4 Burn to ALL enemies.',
    upgraded: { burn: 6, text: 'Apply 6 Burn to ALL enemies.' },
  },
  harpoon_line: {
    name: 'Harpoon Line', cost: 2, kind: 'attack', target: 'enemy', rarity: 'common',
    art: 'harpoon', hue: 196, damage: 14,
    text: 'Deal 14 damage.',
    upgraded: { damage: 19, text: 'Deal 19 damage.' },
  },
  second_wind: {
    name: 'Second Wind', cost: 1, kind: 'skill', target: 'self', rarity: 'common',
    art: 'compass', hue: 130, block: 6, draw: 1,
    text: 'Gain 6 Block. Draw 1 card.',
    upgraded: { block: 9, draw: 2, text: 'Gain 9 Block. Draw 2 cards.' },
  },
  ash_step: {
    name: 'Ash Step', cost: 0, kind: 'skill', target: 'self', rarity: 'uncommon',
    art: 'spark', hue: 280, block: 4, energy: 1, exhaust: true,
    text: 'Gain 4 Block and 1 Energy. Exhaust.',
    upgraded: { block: 7, text: 'Gain 7 Block and 1 Energy. Exhaust.' },
  },
  storm_ledger: {
    name: 'Storm Ledger', cost: 1, kind: 'power', target: 'self', rarity: 'uncommon',
    art: 'ledger', hue: 250, power: 'storm', exhaust: true,
    text: 'Power: at the start of your turn, draw 1 extra card.',
    upgraded: { cost: 0, text: 'Power: at the start of your turn, draw 1 extra card.' },
  },
  furnace_heart: {
    name: 'Furnace Heart', cost: 2, kind: 'power', target: 'self', rarity: 'uncommon',
    art: 'flame', hue: 8, power: 'furnace', exhaust: true,
    text: 'Power: at the start of your turn, apply 2 Burn to ALL enemies.',
    upgraded: { cost: 1, text: 'Power: at the start of your turn, apply 2 Burn to ALL enemies.' },
  },
  iron_tide: {
    name: 'Iron Tide', cost: 2, kind: 'power', target: 'self', rarity: 'uncommon',
    art: 'reef', hue: 190, power: 'irontide', exhaust: true,
    text: 'Power: your Block no longer expires at end of turn.',
    upgraded: { cost: 1, text: 'Power: your Block no longer expires at end of turn.' },
  },
  heavy_anchor: {
    name: 'Heavy Anchor', cost: 3, kind: 'attack', target: 'enemy', rarity: 'uncommon',
    art: 'anchor', hue: 210, damage: 26, vulnerable: 1,
    text: 'Deal 26 damage. Apply 1 Vulnerable.',
    upgraded: { damage: 34, text: 'Deal 34 damage. Apply 1 Vulnerable.' },
  },
  flurry_of_sparks: {
    name: 'Flurry of Sparks', cost: 2, kind: 'attack', target: 'all', rarity: 'uncommon',
    art: 'spark', hue: 30, damage: 7, hits: 1,
    text: 'Deal 7 damage to ALL enemies.',
    upgraded: { damage: 10, text: 'Deal 10 damage to ALL enemies.' },
  },
  deep_breath: {
    name: 'Deep Breath', cost: 1, kind: 'skill', target: 'self', rarity: 'uncommon',
    art: 'wave', hue: 170, heal: 6, exhaust: true,
    text: 'Heal 6 HP. Exhaust.',
    upgraded: { heal: 10, text: 'Heal 10 HP. Exhaust.' },
  },
  whetstone_song: {
    name: 'Whetstone Song', cost: 1, kind: 'power', target: 'self', rarity: 'uncommon',
    art: 'ledger', hue: 90, strength: 2, exhaust: true,
    text: 'Gain 2 Strength for this combat.',
    upgraded: { strength: 3, text: 'Gain 3 Strength for this combat.' },
  },
  riptide_combo: {
    name: 'Riptide Combo', cost: 2, kind: 'attack', target: 'enemy', rarity: 'rare',
    art: 'wave', hue: 214, damage: 5, hits: 3,
    text: 'Deal 5 damage 3 times.',
    upgraded: { damage: 7, text: 'Deal 7 damage 3 times.' },
  },
  leviathan_breath: {
    name: 'Leviathan Breath', cost: 3, kind: 'attack', target: 'all', rarity: 'rare',
    art: 'flame', hue: 4, damage: 16, burn: 4,
    text: 'Deal 16 damage and apply 4 Burn to ALL enemies.',
    upgraded: { damage: 21, burn: 6, text: 'Deal 21 damage and apply 6 Burn to ALL enemies.' },
  },
  perfect_chart: {
    name: 'Perfect Chart', cost: 2, kind: 'skill', target: 'self', rarity: 'rare',
    art: 'compass', hue: 150, draw: 4, energy: 1,
    text: 'Draw 4 cards. Gain 1 Energy.',
    upgraded: { cost: 1, text: 'Draw 4 cards. Gain 1 Energy.' },
  },
  phoenix_page: {
    name: 'Phoenix Page', cost: 2, kind: 'skill', target: 'self', rarity: 'rare',
    art: 'lantern', hue: 20, heal: 12, block: 10, exhaust: true,
    text: 'Heal 12 HP. Gain 10 Block. Exhaust.',
    upgraded: { heal: 16, block: 14, text: 'Heal 16 HP. Gain 14 Block. Exhaust.' },
  },
  glass_cannon_chart: {
    name: 'Glass Cannon Chart', cost: 1, kind: 'attack', target: 'enemy', rarity: 'rare',
    art: 'harpoon', hue: 320, damage: 18, selfDamage: 3,
    text: 'Deal 18 damage. Lose 3 HP.',
    upgraded: { damage: 24, text: 'Deal 24 damage. Lose 3 HP.' },
  },
  curse_ash: {
    name: 'Ashen Regret', cost: 9, kind: 'skill', target: 'none', rarity: 'curse',
    art: 'flame', hue: 0, unplayable: true,
    text: 'Unplayable. A page that only smoulders.',
    upgraded: { text: 'Unplayable. A page that only smoulders.' },
  },
};

export const STARTER_DECK = [
  'ember_slash', 'ember_slash', 'ember_slash', 'ember_slash',
  'tide_guard', 'tide_guard', 'tide_guard', 'tide_guard',
  'kindle', 'chart_wind',
];

export const REWARD_POOL = Object.keys(CARD_LIBRARY).filter(
  (id) => !['starter', 'curse'].includes(CARD_LIBRARY[id].rarity),
);

export function makeCard(id, upgraded = false) {
  return { id, upgraded, uid: Math.random().toString(36).slice(2, 9) };
}

export function cardDef(card) {
  const base = CARD_LIBRARY[card.id];
  if (!card.upgraded) return base;
  return { ...base, ...base.upgraded, name: base.name + '+' };
}

export const RARITY_COLORS = {
  starter: '#9db4c8',
  common: '#c8d6e2',
  uncommon: '#57c7e8',
  rare: '#ffc857',
  curse: '#8a5a6b',
};

export const RELICS = {
  brass_compass: {
    name: 'Brass Compass', icon: 'compass', hue: 42,
    text: 'Draw 1 extra card on the first turn of each combat.',
  },
  ember_amulet: {
    name: 'Ember Amulet', icon: 'flame', hue: 16,
    text: 'Start each combat with 1 Strength.',
  },
  tide_pearl: {
    name: 'Tide Pearl', icon: 'wave', hue: 200,
    text: 'Gain 6 Block at the start of each combat.',
  },
  gilded_atlas: {
    name: 'Gilded Atlas', icon: 'ledger', hue: 48,
    text: 'Earn 25% more gold from battles.',
  },
  storm_lantern: {
    name: 'Storm Lantern', icon: 'lantern', hue: 260,
    text: 'Gain 1 extra Energy on the first turn of each combat.',
  },
  reef_boots: {
    name: 'Reef Boots', icon: 'reef', hue: 160,
    text: 'Heal 4 HP after every battle.',
  },
  anchor_charm: {
    name: 'Anchor Charm', icon: 'anchor', hue: 210,
    text: 'Start each combat with 10 Block.',
  },
  phoenix_quill: {
    name: 'Phoenix Quill', icon: 'spark', hue: 28,
    text: 'The first card you play each combat costs 0.',
  },
};

export const POTIONS = {
  fire_tonic: { name: 'Fire Tonic', icon: 'flame', hue: 14, text: 'Deal 14 damage to ALL enemies.' },
  guard_tonic: { name: 'Guard Tonic', icon: 'reef', hue: 190, text: 'Gain 14 Block.' },
  swift_tonic: { name: 'Swift Tonic', icon: 'compass', hue: 140, text: 'Gain 2 Energy and draw 2 cards.' },
};
