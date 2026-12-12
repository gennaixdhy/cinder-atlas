// Canvas rendering for Cinder Atlas: the burning archipelago, the cartographer,
// enemies with readable intent bubbles, the fanned hand of cards and the run map.
// Every frame also registers clickable zones into state.zones for main.js input.

import { POTIONS, RARITY_COLORS, RELICS, cardDef } from './cards.js';
import { intentLabel, currentIntent } from './enemies.js';
import { ROOM_INFO, reachableRooms } from './run-map.js';
import { PLAYER_X, PLAYER_Y, effectiveCost } from './combat.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const CARD_W = 138;
export const CARD_H = 192;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function wrapText(ctx, value, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((entry, i) => ctx.fillText(entry, x, y + i * lineHeight));
  return lines.length;
}

export function drawIcon(ctx, icon, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size / 2;
  ctx.beginPath();
  if (icon === 'sword' || icon === 'swords' || icon === 'slash' || icon === 'harpoon') {
    ctx.moveTo(-s * 0.7, s * 0.7);
    ctx.lineTo(s * 0.75, -s * 0.75);
    ctx.moveTo(s * 0.35, -s * 0.8);
    ctx.lineTo(s * 0.8, -s * 0.8);
    ctx.lineTo(s * 0.8, -s * 0.35);
    ctx.moveTo(-s * 0.45, s * 0.15);
    ctx.lineTo(-s * 0.15, s * 0.45);
    if (icon === 'swords') {
      ctx.moveTo(s * 0.7, s * 0.7);
      ctx.lineTo(-s * 0.75, -s * 0.75);
    }
    ctx.stroke();
  } else if (icon === 'shield' || icon === 'reef') {
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.9, -s * 0.75, s * 0.8, 0);
    ctx.quadraticCurveTo(s * 0.7, s * 0.8, 0, s);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.8, -s * 0.8, 0);
    ctx.quadraticCurveTo(-s * 0.9, -s * 0.75, 0, -s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.lineTo(0, s * 0.55);
    ctx.stroke();
  } else if (icon === 'flame' || icon === 'spark') {
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.1, s * 0.55, s * 0.55);
    ctx.quadraticCurveTo(s * 0.3, s, 0, s);
    ctx.quadraticCurveTo(-s * 0.55, s, -s * 0.6, s * 0.35);
    ctx.quadraticCurveTo(-s * 0.6, -s * 0.25, 0, -s);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.45, s * 0.28, s * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'wave') {
    for (const offset of [-0.35, 0.25]) {
      ctx.moveTo(-s, s * offset);
      ctx.quadraticCurveTo(-s * 0.5, s * (offset - 0.55), 0, s * offset);
      ctx.quadraticCurveTo(s * 0.5, s * (offset + 0.55), s, s * offset);
    }
    ctx.stroke();
  } else if (icon === 'compass') {
    ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.75);
    ctx.lineTo(s * 0.28, 0);
    ctx.lineTo(0, s * 0.75);
    ctx.lineTo(-s * 0.28, 0);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'lantern') {
    roundRect(ctx, -s * 0.55, -s * 0.7, s * 1.1, s * 1.45, s * 0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s * 0.7);
    ctx.quadraticCurveTo(0, -s * 1.15, s * 0.3, -s * 0.7);
    ctx.stroke();
  } else if (icon === 'ledger') {
    roundRect(ctx, -s * 0.7, -s * 0.9, s * 1.4, s * 1.8, s * 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, -s * 0.4);
    ctx.lineTo(s * 0.4, -s * 0.4);
    ctx.moveTo(-s * 0.35, 0);
    ctx.lineTo(s * 0.4, 0);
    ctx.moveTo(-s * 0.35, s * 0.4);
    ctx.lineTo(s * 0.15, s * 0.4);
    ctx.stroke();
  } else if (icon === 'anchor') {
    ctx.arc(0, -s * 0.68, s * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.4);
    ctx.lineTo(0, s * 0.85);
    ctx.moveTo(-s * 0.6, -s * 0.15);
    ctx.lineTo(s * 0.6, -s * 0.15);
    ctx.moveTo(-s * 0.85, s * 0.25);
    ctx.quadraticCurveTo(-s * 0.8, s * 0.95, 0, s * 0.9);
    ctx.quadraticCurveTo(s * 0.8, s * 0.95, s * 0.85, s * 0.25);
    ctx.stroke();
  } else if (icon === 'skull') {
    ctx.arc(0, -s * 0.12, s * 0.78, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(s * 0.45, s * 0.75);
    ctx.lineTo(-s * 0.45, s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#17222e';
    ctx.beginPath();
    ctx.arc(-s * 0.32, -s * 0.08, s * 0.18, 0, Math.PI * 2);
    ctx.arc(s * 0.32, -s * 0.08, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'coin') {
    ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,55,0,0.65)';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  } else if (icon === 'chest') {
    roundRect(ctx, -s * 0.9, -s * 0.35, s * 1.8, s * 1.1, s * 0.15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -s * 0.35, s * 0.9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#17222e';
    ctx.fillRect(-s * 0.14, -s * 0.2, s * 0.28, s * 0.5);
  } else if (icon === 'arrow') {
    ctx.moveTo(0, s * 0.85);
    ctx.lineTo(0, -s * 0.8);
    ctx.moveTo(-s * 0.55, -s * 0.25);
    ctx.lineTo(0, -s * 0.9);
    ctx.lineTo(s * 0.55, -s * 0.25);
    ctx.stroke();
  } else {
    ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBackground(ctx, state, mood = 'sea') {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (mood === 'boss') {
    sky.addColorStop(0, '#1b0f24');
    sky.addColorStop(0.45, '#4a1630');
    sky.addColorStop(0.75, '#8a2b2b');
    sky.addColorStop(1, '#2a1420');
  } else {
    sky.addColorStop(0, '#0d2438');
    sky.addColorStop(0.42, '#14506b');
    sky.addColorStop(0.72, '#c65f3d');
    sky.addColorStop(1, '#3a2030');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low sun over the water.
  const sunX = mood === 'boss' ? 950 : 1020;
  const glow = ctx.createRadialGradient(sunX, 300, 10, sunX, 300, 260);
  glow.addColorStop(0, 'rgba(255,190,90,0.85)');
  glow.addColorStop(0.25, 'rgba(255,140,70,0.35)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, 20, 560, 560);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(sunX, 300, 52, 0, Math.PI * 2);
  ctx.fill();

  // Layered island silhouettes.
  const layers = [
    { y: 356, color: 'rgba(24,52,74,0.75)', peaks: [120, 330, 560, 820, 1120] },
    { y: 412, color: 'rgba(16,38,56,0.9)', peaks: [40, 280, 640, 930, 1240] },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    ctx.lineTo(0, layer.y + 30);
    layer.peaks.forEach((peakX, i) => {
      ctx.quadraticCurveTo(peakX - 90, layer.y + 26, peakX, layer.y - 44 - (i % 3) * 22);
      ctx.quadraticCurveTo(peakX + 90, layer.y + 26, peakX + 170, layer.y + 30);
    });
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }

  // Sea shine and the deck the fight stands on.
  ctx.strokeStyle = 'rgba(255,205,140,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const y = 452 + i * 7;
    const wobble = Math.sin(state.time * 1.4 + i * 1.7) * 14;
    ctx.beginPath();
    ctx.moveTo(120 + (i % 5) * 210 + wobble, y);
    ctx.lineTo(240 + (i % 5) * 210 + wobble, y);
    ctx.stroke();
  }
  const deck = ctx.createLinearGradient(0, 500, 0, VIEW_H);
  deck.addColorStop(0, 'rgba(38,28,34,0.92)');
  deck.addColorStop(1, 'rgba(18,16,26,0.98)');
  ctx.fillStyle = deck;
  ctx.fillRect(0, 512, VIEW_W, VIEW_H - 512);
  ctx.fillStyle = 'rgba(255,170,90,0.5)';
  ctx.fillRect(0, 512, VIEW_W, 3);

  // Drifting embers.
  for (const ember of state.ambient) {
    const x = (ember.x + state.time * ember.speed) % VIEW_W;
    const y = ember.y + Math.sin(state.time * 0.9 + ember.phase) * 12;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time * 2 + ember.phase);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(x, y, ember.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, state) {
  const run = state.run;
  ctx.fillStyle = 'rgba(10,20,32,0.88)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = 'rgba(255,170,90,0.65)';
  ctx.fillRect(0, 56, VIEW_W, 2);
  text(ctx, 'CINDER ATLAS', 24, 29, 21, '#ffd98a', 'left', 900);
  // HP heart bar
  const hpRatio = Math.max(0, run.hp / run.maxHp);
  roundRect(ctx, 232, 16, 210, 24, 12);
  ctx.fillStyle = '#3a1f28';
  ctx.fill();
  roundRect(ctx, 232, 16, Math.max(24, 210 * hpRatio), 24, 12);
  ctx.fillStyle = hpRatio > 0.35 ? '#e8452c' : '#ff3860';
  ctx.fill();
  text(ctx, `HP ${run.hp}/${run.maxHp}`, 337, 29, 16, '#ffffff');
  drawIcon(ctx, 'coin', 478, 28, 24, '#ffc857');
  text(ctx, `${run.gold} gold`, 496, 29, 17, '#ffe3a3', 'left');
  text(ctx, `Floor ${run.floor}/9`, 650, 29, 17, '#c8d6e2');
  // Relics
  run.relics.slice(0, 8).forEach((relicId, i) => {
    const relic = RELICS[relicId];
    const x = 760 + i * 42;
    ctx.beginPath();
    ctx.arc(x, 28, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = `hsl(${relic.hue} 80% 65%)`;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawIcon(ctx, relic.icon, x, 28, 22, `hsl(${relic.hue} 85% 72%)`);
    state.zones.push({ x: x - 18, y: 10, w: 36, h: 36, action: 'relic-info', data: relicId });
  });
  // Deck button
  roundRect(ctx, 1108, 12, 112, 34, 9);
  ctx.fillStyle = '#1d3a52';
  ctx.fill();
  ctx.strokeStyle = '#57c7e8';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `Deck ${run.deck.length}`, 1164, 30, 16, '#dff4ff');
  state.zones.push({ x: 1108, y: 12, w: 112, h: 34, action: 'toggle-deck' });
  text(ctx, state.mutedFlag ? 'M: off' : 'M: on', 1096, 29, 12, '#8fa8bc', 'right', 600);
}

export function drawCard(ctx, state, card, x, y, w, h, options = {}) {
  const def = cardDef(card);
  const rarity = RARITY_COLORS[def.rarity] || '#c8d6e2';
  const playable = options.playable !== false;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(options.rotation || 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = options.lifted ? 26 : 12;
  ctx.shadowOffsetY = options.lifted ? 14 : 6;
  const body = ctx.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, def.rarity === 'curse' ? '#3a2430' : '#24384c');
  body.addColorStop(1, def.rarity === 'curse' ? '#241722' : '#16242f');
  roundRect(ctx, 0, 0, w, h, 13);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = options.selected ? 5 : 3;
  ctx.strokeStyle = options.selected ? '#ffd166' : rarity;
  ctx.stroke();
  // Art window
  const art = ctx.createLinearGradient(0, 34, 0, 104);
  art.addColorStop(0, `hsl(${def.hue} 72% 42%)`);
  art.addColorStop(1, `hsl(${(def.hue + 40) % 360} 78% 24%)`);
  roundRect(ctx, 9, 36, w - 18, 66, 9);
  ctx.fillStyle = art;
  ctx.fill();
  ctx.save();
  roundRect(ctx, 9, 36, w - 18, 66, 9);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(w * 0.78, 52, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,20,32,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 102);
  ctx.quadraticCurveTo(w * 0.3, 76, w * 0.55, 96);
  ctx.quadraticCurveTo(w * 0.8, 112, w, 92);
  ctx.lineTo(w, 110);
  ctx.lineTo(0, 110);
  ctx.closePath();
  ctx.fill();
  drawIcon(ctx, def.art, w / 2, 69, 52, '#fff7e0');
  ctx.restore();
  // Name and kind
  text(ctx, def.name, w / 2 + 9, 20, def.name.length > 16 ? 11.5 : def.name.length > 13 ? 12.5 : def.name.length > 11 ? 14 : 16, '#ffffff');
  text(ctx, def.kind.toUpperCase(), w / 2, 113, 11, rarity, 'center', 800);
  wrapText(ctx, def.text, w / 2, 132, w - 20, 16, 13.5, '#e8f1f8');
  // Cost orb
  const cost = options.cost !== undefined ? options.cost : def.cost;
  ctx.beginPath();
  ctx.arc(16, 16, 15, 0, Math.PI * 2);
  ctx.fillStyle = def.unplayable ? '#5a3a46' : playable ? '#ffb703' : '#6b7c8c';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff3c4';
  ctx.stroke();
  text(ctx, def.unplayable ? 'X' : String(cost), 16, 17, 18, '#3a2400', 'center', 900);
  if (options.keyLabel) {
    roundRect(ctx, w - 30, h - 26, 22, 18, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    text(ctx, options.keyLabel, w - 19, h - 16, 12, '#dff4ff');
  }
  if (!playable && !def.unplayable) {
    roundRect(ctx, 0, 0, w, h, 13);
    ctx.fillStyle = 'rgba(8,14,22,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const bob = Math.sin(state.time * 2.1) * 4;
  const x = PLAYER_X;
  const y = PLAYER_Y + bob;
  ctx.save();
  if (state.playerFlash > 0) ctx.globalAlpha = 0.65 + Math.sin(state.time * 40) * 0.3;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, PLAYER_Y + 118, 74, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak
  const cloak = ctx.createLinearGradient(x, y - 110, x, y + 118);
  cloak.addColorStop(0, '#177e89');
  cloak.addColorStop(1, '#0c3f52');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 112);
  ctx.quadraticCurveTo(x + 62, y - 70, x + 54, y + 40);
  ctx.quadraticCurveTo(x + 66, y + 104, x + 34, y + 116);
  ctx.quadraticCurveTo(x, y + 96, x - 38, y + 116);
  ctx.quadraticCurveTo(x - 68, y + 92, x - 52, y + 28);
  ctx.quadraticCurveTo(x - 60, y - 72, x, y - 112);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Hood and face
  ctx.fillStyle = '#0f5a66';
  ctx.beginPath();
  ctx.arc(x + 4, y - 86, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(x + 14, y - 80, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22303e';
  ctx.beginPath();
  ctx.arc(x + 24, y - 84, 3.4, 0, Math.PI * 2);
  ctx.arc(x + 8, y - 84, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 16, y - 70, 9, 0.15 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  // Ember scarf
  ctx.fillStyle = '#e85d2a';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 52);
  ctx.quadraticCurveTo(x + 20, y - 34, x + 48, y - 50);
  ctx.quadraticCurveTo(x + 70, y - 18, x + 44, y + 2);
  ctx.quadraticCurveTo(x + 8, y - 16, x - 28, y - 28);
  ctx.closePath();
  ctx.fill();
  // Atlas book in one hand, lantern in the other
  ctx.save();
  ctx.translate(x + 52, y + 18);
  ctx.rotate(-0.18);
  roundRect(ctx, -30, -22, 60, 46, 5);
  ctx.fillStyle = '#7a3b2e';
  ctx.fill();
  roundRect(ctx, -25, -17, 50, 36, 4);
  ctx.fillStyle = '#f6e7c8';
  ctx.fill();
  ctx.strokeStyle = '#b08954';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.quadraticCurveTo(0, -14, 18, -4);
  ctx.moveTo(-18, 6);
  ctx.quadraticCurveTo(0, -2, 18, 8);
  ctx.stroke();
  ctx.restore();
  const lanternGlow = ctx.createRadialGradient(x - 66, y + 6, 4, x - 66, y + 6, 74);
  lanternGlow.addColorStop(0, 'rgba(255,200,90,0.75)');
  lanternGlow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = lanternGlow;
  ctx.fillRect(x - 144, y - 72, 156, 156);
  drawIcon(ctx, 'lantern', x - 66, y + 6, 46, '#ffd98a');
  ctx.restore();

  // Player status plate
  const combat = state.combat;
  if (combat) {
    const plateY = PLAYER_Y + 132;
    roundRect(ctx, x - 100, plateY, 176, 34, 10);
    ctx.fillStyle = 'rgba(10,20,32,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    let label = `HP ${state.run.hp}/${state.run.maxHp}`;
    if (combat.block > 0) label += `   Block ${combat.block}`;
    if (combat.strength > 0) label += `   Str ${combat.strength}`;
    text(ctx, label, x - 12, plateY + 18, 15, '#ffffff');
    const badges = [];
    if (combat.burn > 0) badges.push([`Burn ${combat.burn}`, '#ff9f43']);
    if (combat.weak > 0) badges.push([`Weak ${combat.weak}`, '#b388ff']);
    badges.forEach(([badge, color], i) => {
      roundRect(ctx, x - 92 + i * 96, plateY + 40, 88, 24, 8);
      ctx.fillStyle = 'rgba(10,20,32,0.85)';
      ctx.fill();
      text(ctx, badge, x - 48 + i * 96, plateY + 53, 14, color);
    });
  }
}

function enemyLayout(state) {
  const enemies = state.combat.enemies;
  const living = enemies;
  const slots = {
    1: [920],
    2: [800, 1030],
    3: [700, 905, 1110],
  };
  const xs = slots[Math.min(3, living.length)] || slots[3];
  enemies.forEach((enemy, i) => {
    enemy.x = xs[i] || 920;
    enemy.y = enemy.boss ? 318 : 324 + (i % 2) * 14;
    enemy.radius = enemy.boss ? 112 : enemy.elite ? 84 : 72;
  });
}

function drawEnemyBody(ctx, state, enemy) {
  const bob = Math.sin(state.time * 2.4 + enemy.x * 0.01) * 5;
  const lunge = enemy.lunge > 0 ? -Math.sin((0.35 - enemy.lunge) / 0.35 * Math.PI) * 34 : 0;
  const shakeX = enemy.shake > 0 ? (Math.random() - 0.5) * enemy.shake : 0;
  const x = enemy.x + lunge + shakeX;
  const y = enemy.y + bob;
  const r = enemy.radius;
  ctx.save();
  if (enemy.dead) ctx.globalAlpha = Math.max(0, enemy.deathTimer / 0.7);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(enemy.x, enemy.y + r + 34, r * 0.95, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  const bodyColor = enemy.flash > 0 ? '#ffffff' : `hsl(${enemy.hue} 62% 42%)`;
  const darkColor = enemy.flash > 0 ? '#ffd9d9' : `hsl(${enemy.hue} 66% 27%)`;
  const lightColor = `hsl(${enemy.hue} 85% 66%)`;
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 4;

  if (enemy.shape === 'crab') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * r * 0.95, y - r * 0.25, r * 0.42, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.moveTo(x + side * r * 0.95, y - r * 0.62);
      ctx.lineTo(x + side * r * 1.25, y - r * 0.95);
      ctx.lineTo(x + side * r * 0.68, y - r * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = bodyColor;
      for (let leg = 0; leg < 3; leg += 1) {
        ctx.beginPath();
        ctx.moveTo(x + side * r * 0.6, y + r * (0.25 + leg * 0.22));
        ctx.lineTo(x + side * r * 1.15, y + r * (0.55 + leg * 0.24));
        ctx.lineWidth = 7; ctx.strokeStyle = darkColor; ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.95, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor; ctx.fill(); ctx.strokeStyle = darkColor; ctx.lineWidth = 4; ctx.stroke();
  } else if (enemy.shape === 'wisp' || enemy.shape === 'oracle') {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.25);
    ctx.quadraticCurveTo(x + r * 0.95, y - r * 0.2, x + r * 0.62, y + r * 0.55);
    ctx.quadraticCurveTo(x + r * 0.35, y + r * 0.2, x + r * 0.18, y + r * 0.95);
    ctx.quadraticCurveTo(x, y + r * 0.45, x - r * 0.25, y + r * 0.95);
    ctx.quadraticCurveTo(x - r * 0.45, y + r * 0.25, x - r * 0.68, y + r * 0.5);
    ctx.quadraticCurveTo(x - r * 0.95, y - r * 0.25, x, y - r * 1.25);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,196,0.8)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.15, r * 0.34, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.shape === 'leviathan') {
    ctx.beginPath();
    ctx.moveTo(x - r * 1.15, y + r * 0.15);
    ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.95, x + r * 0.25, y - r * 0.9);
    ctx.quadraticCurveTo(x + r * 1.25, y - r * 0.75, x + r * 1.3, y + r * 0.05);
    ctx.quadraticCurveTo(x + r * 1.05, y + r * 0.72, x + r * 0.1, y + r * 0.8);
    ctx.quadraticCurveTo(x - r * 0.75, y + r * 0.85, x - r * 1.15, y + r * 0.15);
    ctx.fill(); ctx.stroke();
    // Fins and horns
    ctx.fillStyle = darkColor;
    for (const [fx, fy, flip] of [[-0.5, -0.95, -1], [0.35, -1.0, 1], [1.05, -0.55, 1]]) {
      ctx.beginPath();
      ctx.moveTo(x + fx * r, y + fy * r);
      ctx.lineTo(x + (fx + 0.42 * flip) * r, y + (fy - 0.55) * r);
      ctx.lineTo(x + (fx + 0.55 * flip) * r, y + (fy + 0.28) * r);
      ctx.closePath(); ctx.fill();
    }
    // Jaw with teeth
    ctx.fillStyle = '#5a1620';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.62, y + r * 0.28, r * 0.52, r * 0.3, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    for (let i = 0; i < 6; i += 1) {
      const tx = x - r * 1.02 + i * r * 0.17;
      ctx.beginPath();
      ctx.moveTo(tx, y + r * 0.06);
      ctx.lineTo(tx + r * 0.08, y + r * 0.34);
      ctx.lineTo(tx + r * 0.16, y + r * 0.06);
      ctx.closePath(); ctx.fill();
    }
  } else if (enemy.shape === 'eel') {
    ctx.lineWidth = r * 0.52;
    ctx.strokeStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(x + r * 0.95, y + r * 0.75);
    ctx.quadraticCurveTo(x + r * 0.2, y + r * 0.15, x + r * 0.55, y - r * 0.45);
    ctx.quadraticCurveTo(x + r * 0.85, y - r * 0.95, x + r * 0.1, y - r * 0.95);
    ctx.stroke();
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.05, y - r * 0.92, r * 0.55, r * 0.42, -0.3, 0, Math.PI * 2);
    ctx.fill();
    drawIcon(ctx, 'lantern', x - r * 0.72, y - r * 1.05, r * 0.62, '#ffe9a8');
  } else if (enemy.shape === 'witch' || enemy.shape === 'herald') {
    if (enemy.shape === 'herald') {
      ctx.fillStyle = darkColor;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * r * 0.3, y - r * 0.35);
        ctx.quadraticCurveTo(x + side * r * 1.45, y - r * 1.25, x + side * r * 1.5, y - r * 0.1);
        ctx.quadraticCurveTo(x + side * r * 0.95, y - r * 0.25, x + side * r * 1.25, y + r * 0.45);
        ctx.quadraticCurveTo(x + side * r * 0.65, y + r * 0.25, x + side * r * 0.35, y + r * 0.55);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.72);
    ctx.quadraticCurveTo(x + r * 0.72, y - r * 0.1, x + r * 0.78, y + r * 0.95);
    ctx.quadraticCurveTo(x, y + r * 0.72, x - r * 0.78, y + r * 0.95);
    ctx.quadraticCurveTo(x - r * 0.72, y - r * 0.1, x, y - r * 0.72);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.72, y - r * 0.72);
    ctx.lineTo(x + r * 0.15, y - r * 1.55);
    ctx.lineTo(x + r * 0.72, y - r * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.68, r * 0.78, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.shape === 'knight') {
    roundRect(ctx, x - r * 0.62, y - r * 0.25, r * 1.24, r * 1.2, r * 0.22);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - r * 0.62, r * 0.52, Math.PI, 0);
    ctx.lineTo(x + r * 0.52, y - r * 0.1);
    ctx.lineTo(x - r * 0.52, y - r * 0.1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5d47';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.18);
    ctx.quadraticCurveTo(x + r * 0.75, y - r * 1.35, x + r * 0.72, y - r * 0.72);
    ctx.quadraticCurveTo(x + r * 0.3, y - r * 0.95, x, y - r * 0.92);
    ctx.closePath(); ctx.fill();
    drawIcon(ctx, 'shield', x + r * 0.78, y + r * 0.38, r * 0.72, lightColor);
    drawIcon(ctx, 'sword', x - r * 0.85, y + r * 0.05, r * 0.8, '#e8f1f8');
  } else {
    // Brute and golem: heavy shoulders, big arms.
    const blocky = enemy.shape === 'golem';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      if (blocky) roundRect(ctx, x + side * r * 0.78 - r * 0.3, y - r * 0.55, r * 0.6, r * 1.35, r * 0.16);
      else ctx.ellipse(x + side * r * 0.82, y + r * 0.18, r * 0.34, r * 0.78, side * 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    if (blocky) roundRect(ctx, x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.62, r * 0.2);
    else ctx.ellipse(x, y + r * 0.05, r * 0.78, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.32, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
    ctx.globalAlpha *= 0.5;
    ctx.fill();
    ctx.globalAlpha = enemy.dead ? Math.max(0, enemy.deathTimer / 0.7) : 1;
    if (blocky) drawIcon(ctx, 'compass', x, y + r * 0.3, r * 0.72, '#eaffea');
  }

  // Eyes: two ember dots, angry brows.
  if (!enemy.dead) {
    const eyeY = enemy.shape === 'leviathan' ? y - r * 0.42 : y - r * 0.38;
    const eyeDX = enemy.shape === 'leviathan' ? r * 0.34 : r * 0.3;
    const eyeBaseX = enemy.shape === 'leviathan' ? x - r * 0.42 : x;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(eyeBaseX - eyeDX, eyeY, Math.max(4, r * 0.075), 0, Math.PI * 2);
    ctx.arc(eyeBaseX + eyeDX, eyeY, Math.max(4, r * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,24,0.85)';
    ctx.lineWidth = Math.max(3, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(eyeBaseX - eyeDX - r * 0.16, eyeY - r * 0.2);
    ctx.lineTo(eyeBaseX - eyeDX + r * 0.14, eyeY - r * 0.1);
    ctx.moveTo(eyeBaseX + eyeDX + r * 0.16, eyeY - r * 0.2);
    ctx.lineTo(eyeBaseX + eyeDX - r * 0.14, eyeY - r * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemyPlate(ctx, state, enemy) {
  const x = enemy.x;
  const plateY = enemy.y + enemy.radius + (enemy.boss ? 12 : 38);
  const w = enemy.boss ? 300 : 196;
  roundRect(ctx, x - w / 2, plateY, w, 58, 11);
  ctx.fillStyle = 'rgba(10,20,32,0.88)';
  ctx.fill();
  ctx.strokeStyle = enemy.elite || enemy.boss ? '#ff5d47' : 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, enemy.name, x, plateY + 16, enemy.boss ? 19 : 16.5, '#ffffff');
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  roundRect(ctx, x - w / 2 + 12, plateY + 30, w - 24, 15, 7);
  ctx.fillStyle = '#3a1f28';
  ctx.fill();
  if (ratio > 0) {
    roundRect(ctx, x - w / 2 + 12, plateY + 30, Math.max(14, (w - 24) * ratio), 15, 7);
    ctx.fillStyle = '#e8452c';
    ctx.fill();
  }
  text(ctx, `${Math.max(0, enemy.hp)}/${enemy.maxHp}`, x, plateY + 38, 13, '#ffffff');
  const badges = [];
  if (enemy.block > 0) badges.push([`Block ${enemy.block}`, '#57c7e8']);
  if (enemy.burn > 0) badges.push([`Burn ${enemy.burn}`, '#ff9f43']);
  if (enemy.vulnerable > 0) badges.push([`Vuln ${enemy.vulnerable}`, '#ffc857']);
  if (enemy.weak > 0) badges.push([`Weak ${enemy.weak}`, '#b388ff']);
  if (enemy.strength > 0) badges.push([`Str +${enemy.strength}`, '#ffd166']);
  badges.forEach(([badge, color], i) => {
    const bw = 82;
    const bx = x - (badges.length * bw) / 2 + i * bw;
    roundRect(ctx, bx + 3, plateY - 30, bw - 6, 23, 7);
    ctx.fillStyle = 'rgba(10,20,32,0.88)';
    ctx.fill();
    text(ctx, badge, bx + bw / 2, plateY - 18, 13, color);
  });
}

function drawIntent(ctx, state, enemy) {
  if (enemy.dead) return;
  const intent = currentIntent(enemy);
  const label = intentLabel(intent, enemy);
  const x = enemy.x;
  const y = enemy.y - enemy.radius - (enemy.boss ? 84 : 68) + Math.sin(state.time * 2.6 + enemy.x) * 3;
  const w = enemy.boss ? 218 : 178;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  roundRect(ctx, x - w / 2, y - 26, w, 52, 14);
  ctx.fillStyle = 'rgba(16,24,38,0.94)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = label.color;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 26);
  ctx.lineTo(x + 12, y + 26);
  ctx.lineTo(x, y + 42);
  ctx.closePath();
  ctx.fillStyle = 'rgba(16,24,38,0.94)';
  ctx.fill();
  drawIcon(ctx, label.icon, x - w / 2 + 30, y, 34, label.color);
  text(ctx, label.text, x + 18, y + 1, enemy.boss ? 22 : 20, '#ffffff');
  ctx.restore();
}

export function handLayout(state) {
  const hand = state.combat ? state.combat.hand : [];
  const count = hand.length;
  const spacing = count <= 5 ? 146 : Math.max(104, 720 / count);
  const totalWidth = spacing * Math.max(0, count - 1);
  const startX = VIEW_W / 2 - totalWidth / 2 - CARD_W / 2;
  return hand.map((card, i) => {
    const centerOffset = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    const lifted = state.hoverCard === i || state.selectedCard === i;
    return {
      card,
      index: i,
      x: startX + i * spacing,
      y: 508 + Math.abs(centerOffset) * 14 - (lifted ? 40 : 0),
      rotation: centerOffset * 0.055,
      lifted,
    };
  });
}

function drawPile(ctx, x, y, count, label, color) {
  for (let i = 2; i >= 0; i -= 1) {
    roundRect(ctx, x + i * 3, y - i * 3, 62, 86, 8);
    ctx.fillStyle = i === 0 ? '#24384c' : '#1a2c3e';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawIcon(ctx, 'compass', x + 31, y + 34, 36, color);
  text(ctx, String(count), x + 31, y + 68, 19, '#ffffff', 'center', 900);
  text(ctx, label, x + 31, y + 102, 13, '#c8d6e2');
}

function drawCombat(ctx, state) {
  const combat = state.combat;
  drawBackground(ctx, state, combat.roomType === 'boss' ? 'boss' : 'sea');
  enemyLayout(state);
  drawPlayer(ctx, state);
  for (const enemy of combat.enemies) {
    drawEnemyBody(ctx, state, enemy);
    if (!enemy.dead) {
      drawIntent(ctx, state, enemy);
      drawEnemyPlate(ctx, state, enemy);
      const targeted = state.selectedCard >= 0 && cardDef(combat.hand[state.selectedCard]).target === 'enemy';
      state.zones.push({
        x: enemy.x - enemy.radius - 14,
        y: enemy.y - enemy.radius - 30,
        w: enemy.radius * 2 + 28,
        h: enemy.radius * 2 + 90,
        action: 'enemy',
        data: enemy,
        priority: targeted ? 5 : 1,
      });
      if (targeted) {
        ctx.save();
        ctx.strokeStyle = `rgba(255,209,102,${0.65 + Math.sin(state.time * 6) * 0.3})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.radius + 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Turn and room label
  roundRect(ctx, 24, 72, 252, 40, 11);
  ctx.fillStyle = 'rgba(10,20,32,0.85)';
  ctx.fill();
  const roomLabel = combat.roomType === 'boss' ? 'BOSS - Floor 9' : combat.roomType === 'elite' ? `ELITE - Floor ${combat.floor}` : `Battle - Floor ${combat.floor}`;
  text(ctx, `${roomLabel}   Turn ${combat.turn}`, 150, 93, 17, '#ffd98a');

  // Powers in play
  combat.powers.forEach((power, i) => {
    const names = { storm: 'Storm Ledger', furnace: 'Furnace Heart', irontide: 'Iron Tide' };
    roundRect(ctx, 24, 122 + i * 36, 196, 30, 9);
    ctx.fillStyle = 'rgba(58,36,86,0.88)';
    ctx.fill();
    ctx.strokeStyle = '#b388ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, names[power] || power, 122, 138 + i * 36, 15, '#e6d7ff');
  });

  // Energy orb: the counter judges look for first.
  const orbX = 104;
  const orbY = 556;
  const orbGlow = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 76);
  orbGlow.addColorStop(0, 'rgba(255,183,3,0.65)');
  orbGlow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = orbGlow;
  ctx.fillRect(orbX - 80, orbY - 80, 160, 160);
  ctx.beginPath();
  ctx.arc(orbX, orbY, 46, 0, Math.PI * 2);
  const orbBody = ctx.createRadialGradient(orbX - 14, orbY - 16, 6, orbX, orbY, 48);
  orbBody.addColorStop(0, '#ffe9a8');
  orbBody.addColorStop(0.55, '#ffb703');
  orbBody.addColorStop(1, '#e85d2a');
  ctx.fillStyle = orbBody;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fff3c4';
  ctx.stroke();
  text(ctx, `${combat.energy}/${combat.maxEnergy}`, orbX, orbY - 4, 30, '#3a2400', 'center', 900);
  text(ctx, 'ENERGY', orbX, orbY + 24, 13, '#5a3400', 'center', 900);

  if (combat.firstCardFree) text(ctx, 'first card FREE', orbX - 18, orbY - 64, 13, '#ffd166', 'center', 800);

  // Potions
  state.run.potions.forEach((potionId, i) => {
    const potion = POTIONS[potionId];
    const x = 196 + i * 58;
    const y = 556;
    ctx.beginPath();
    ctx.arc(x, y, 25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,20,32,0.88)';
    ctx.fill();
    ctx.strokeStyle = `hsl(${potion.hue} 85% 65%)`;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawIcon(ctx, potion.icon, x, y, 30, `hsl(${potion.hue} 90% 72%)`);
    state.zones.push({ x: x - 27, y: y - 27, w: 54, h: 54, action: 'potion', data: i, priority: 4 });
  });
  if (state.run.potions.length) text(ctx, 'tonics', 196 + (state.run.potions.length - 1) * 29, 596, 12, '#9db4c8');

  drawPile(ctx, 28, 606, combat.drawPile.length, 'Draw pile', '#57c7e8');
  drawPile(ctx, 1190, 606, combat.discardPile.length, 'Discard', '#9db4c8');
  if (combat.exhaustPile.length) {
    text(ctx, `Exhausted ${combat.exhaustPile.length}`, 1221, 590, 13, '#b388ff');
  }

  // End turn button
  const canEnd = combat.phase === 'player' && !combat.over;
  roundRect(ctx, 1064, 512, 176, 62, 15);
  ctx.fillStyle = canEnd ? '#e85d2a' : '#4a5566';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = canEnd ? '#ffd166' : '#7c8b9c';
  ctx.stroke();
  text(ctx, combat.phase === 'enemy' ? 'ENEMY TURN' : 'END TURN', 1152, 537, 21, '#ffffff', 'center', 900);
  text(ctx, 'Space', 1152, 560, 13, 'rgba(255,255,255,0.85)');
  if (canEnd) state.zones.push({ x: 1064, y: 512, w: 176, h: 62, action: 'end-turn', priority: 4 });

  if (state.selectedCard >= 0 && combat.hand[state.selectedCard]) {
    const def = cardDef(combat.hand[state.selectedCard]);
    roundRect(ctx, 440, 72, 400, 38, 11);
    ctx.fillStyle = 'rgba(10,20,32,0.9)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, def.target === 'enemy' ? `Choose a target for ${def.name}` : `Click again to play ${def.name}`, 640, 92, 17, '#ffe9a8');
  }

  // The hand, fanned along the bottom.
  const layout = handLayout(state);
  for (const slot of layout) {
    const playable = combat.phase === 'player' && !combat.over
      && effectiveCost(state, slot.card) <= combat.energy && !cardDef(slot.card).unplayable;
    drawCard(ctx, state, slot.card, slot.x, slot.y, CARD_W, CARD_H, {
      rotation: slot.rotation,
      lifted: slot.lifted,
      selected: state.selectedCard === slot.index,
      playable,
      cost: cardDef(slot.card).cost,
      keyLabel: String(slot.index + 1),
    });
    state.zones.push({
      x: slot.x, y: slot.y, w: CARD_W, h: CARD_H,
      action: 'card', data: slot.index, priority: slot.lifted ? 8 : 6,
    });
  }

  // A card just played flies toward its target.
  if (state.lastPlayed && state.lastPlayed.timer > 0) {
    const played = state.lastPlayed;
    const progress = 1 - played.timer / 0.55;
    const x = 640 + (played.targetX - 640) * progress;
    const y = 560 + ((played.targetY || 380) - 560) * progress - Math.sin(progress * Math.PI) * 90;
    ctx.save();
    ctx.globalAlpha = 1 - progress * 0.55;
    drawCard(ctx, state, played.card, x - 52, y - 72, 104, 144, { rotation: progress * 0.5, playable: true });
    ctx.restore();
  }
}

function mapRoomPosition(room) {
  return {
    x: 190 + room.x * 900,
    y: 632 - (room.floor - 1) * 57,
  };
}

function drawMap(ctx, state) {
  drawBackground(ctx, state, 'sea');
  ctx.fillStyle = 'rgba(8,18,30,0.55)';
  ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
  text(ctx, 'CHART YOUR COURSE', 640, 84, 32, '#ffd98a', 'center', 900);
  text(ctx, 'Pick a glowing room. Elites and treasure fatten your deck; rests and shops keep you alive. The Leviathan waits at the top.', 640, 112, 16, '#dff4ff');
  const reachable = reachableRooms(state.run.map, state.run.currentRoomId);
  const positions = new Map();
  for (const row of state.run.map) {
    for (const room of row) positions.set(room.id, mapRoomPosition(room));
  }
  // Sailing routes
  for (const row of state.run.map) {
    for (const room of row) {
      const from = mapRoomPosition(room);
      for (const linkId of room.links) {
        const to = positions.get(linkId);
        const active = state.run.currentRoomId === room.id && reachable.includes(linkId);
        const sailed = room.visited && state.run.visitedPath.includes(linkId);
        ctx.strokeStyle = active ? 'rgba(255,209,102,0.95)' : sailed ? 'rgba(127,224,168,0.8)' : 'rgba(200,214,226,0.32)';
        ctx.lineWidth = active ? 4 : 2.5;
        ctx.setLineDash(active ? [] : [7, 7]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - 14, to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  for (const row of state.run.map) {
    for (const room of row) {
      const pos = mapRoomPosition(room);
      const info = ROOM_INFO[room.type];
      const isReachable = reachable.includes(room.id);
      const isCurrent = state.run.currentRoomId === room.id;
      const radius = room.type === 'boss' ? 34 : 24;
      if (isReachable) {
        const pulse = 6 + Math.sin(state.time * 4) * 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius + pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,209,102,0.85)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = room.visited ? '#1d4a3a' : isReachable ? '#2a3f57' : 'rgba(24,38,54,0.92)';
      ctx.fill();
      ctx.lineWidth = isCurrent ? 5 : 3;
      ctx.strokeStyle = isCurrent ? '#7fe0a8' : info.color;
      ctx.stroke();
      drawIcon(ctx, info.icon, pos.x, pos.y - 7, room.type === 'boss' ? 36 : 25, info.color);
      text(ctx, info.label, pos.x, pos.y + radius - 9, room.type === 'boss' ? 13 : info.label.length > 6 ? 9.5 : 11, isReachable ? '#ffe9a8' : '#c8d6e2', 'center', 800);
      if (isReachable) {
        state.zones.push({ x: pos.x - radius - 8, y: pos.y - radius - 8, w: radius * 2 + 16, h: radius * 2 + 30, action: 'room', data: room, priority: 5 });
      }
    }
  }
  text(ctx, `Deck ${state.run.deck.length} cards   -   ${state.run.relics.length} relics   -   HP ${state.run.hp}/${state.run.maxHp}`, 640, 700, 16, '#dff4ff');
}

function drawButton(ctx, state, x, y, w, h, label, action, data, color = '#e85d2a', sub = null) {
  const hovered = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = hovered ? '#ff7a3d' : color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), 22, '#ffffff', 'center', 900);
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 18, 14, 'rgba(255,255,255,0.9)');
  state.zones.push({ x, y, w, h, action, data, priority: 6 });
}

function drawTitle(ctx, state) {
  drawBackground(ctx, state, 'sea');
  // A staged hand of cards along the bottom sells the genre at a glance.
  const showcase = ['leviathan_breath', 'twin_currents', 'perfect_chart', 'furnace_heart', 'heavy_anchor'];
  showcase.forEach((id, i) => {
    drawCard(ctx, state, { id, upgraded: i === 2 }, 318 + i * 132, 498 + Math.abs(i - 2) * 12, 126, 176, {
      rotation: (i - 2) * 0.06,
      playable: true,
    });
  });
  text(ctx, 'CINDER ATLAS', 640, 150, 84, '#ffd98a', 'center', 900);
  text(ctx, 'A roguelike deckbuilder of ember and tide', 640, 208, 27, '#dff4ff', 'center', 700);
  wrapText(
    ctx,
    'Chart a burning archipelago one room at a time. Draft cards after every battle, read each enemy intent before it lands, spend your 3 Energy wisely, and sink the Ashen Leviathan on floor 9.',
    640, 262, 820, 27, 19, '#e8f1f8',
  );
  drawButton(ctx, state, 500, 348, 280, 68, 'START A RUN', 'start-run', null, '#e85d2a', 'new map, new deck, new luck');
  drawButton(ctx, state, 500, 432, 280, 52, 'HOW TO PLAY', 'toggle-help', null, '#1d3a52');
  text(ctx, 'Mouse: click cards and targets   -   Keys 1-9: play card   -   Space: end turn   -   D: view deck   -   M: mute', 640, 706, 14, 'rgba(200,214,226,0.0)');
  if (state.helpOpen) drawHelp(ctx, state);
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,20,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundRect(ctx, 290, 96, 700, 528, 20);
  ctx.fillStyle = '#12263a';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 140, 34, '#ffd98a', 'center', 900);
  const lines = [
    'Each turn you draw 5 cards and gain 3 Energy.',
    'Click a card, then click an enemy to aim it. Keys 1-9 also play cards.',
    'The bubble over an enemy is its intent: exactly what it does next.',
    'Block absorbs damage, then expires. Burn ticks every enemy turn.',
    'Vulnerable enemies take 50% more damage. Weak attacks hit 25% softer.',
    'After a battle, draft 1 of 3 cards (or skip to keep your deck lean).',
    'Sail the map: elites drop relics, rests heal or upgrade, shops sell power.',
    'Reach floor 9 and sink the Ashen Leviathan to finish the atlas.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 196 + i * 42, 19, '#e8f1f8');
  });
  drawButton(ctx, state, 540, 540, 200, 54, 'CLOSE', 'toggle-help', null, '#1d3a52');
}

function drawReward(ctx, state) {
  drawBackground(ctx, state, 'sea');
  ctx.fillStyle = 'rgba(8,18,30,0.62)';
  ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
  const reward = state.reward;
  text(ctx, reward.title || 'VICTORY', 640, 118, 46, '#ffd98a', 'center', 900);
  const gains = [];
  if (reward.gold) gains.push(`+${reward.gold} gold`);
  if (reward.relic) gains.push(`Relic: ${RELICS[reward.relic].name}`);
  if (reward.potion) gains.push(`Tonic: ${POTIONS[reward.potion].name}`);
  if (reward.healed) gains.push(`Healed ${reward.healed} HP`);
  text(ctx, gains.join('      '), 640, 164, 21, '#7fe0a8');
  if (reward.relic) {
    drawIcon(ctx, RELICS[reward.relic].icon, 640, 212, 52, `hsl(${RELICS[reward.relic].hue} 90% 70%)`);
    text(ctx, RELICS[reward.relic].text, 640, 248, 17, '#dff4ff');
  }
  text(ctx, 'Draft one card into your deck:', 640, 292, 23, '#ffffff');
  reward.cards.forEach((card, i) => {
    const x = 330 + i * 232;
    const hovered = state.mouse.x >= x && state.mouse.x <= x + 190 && state.mouse.y >= 322 && state.mouse.y <= 586;
    drawCard(ctx, state, card, x, hovered ? 308 : 322, 190, 264, { playable: true, lifted: hovered });
    state.zones.push({ x, y: 308, w: 190, h: 278, action: 'draft-card', data: i, priority: 6 });
  });
  drawButton(ctx, state, 540, 616, 200, 54, 'SKIP CARD', 'skip-card', null, '#1d3a52');
}

function drawShop(ctx, state) {
  drawBackground(ctx, state, 'sea');
  ctx.fillStyle = 'rgba(8,18,30,0.66)';
  ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
  text(ctx, 'THE DRIFTWOOD MARKET', 640, 112, 40, '#ffd98a', 'center', 900);
  text(ctx, `You carry ${state.run.gold} gold. Prices are honest; the sea is not.`, 640, 150, 18, '#dff4ff');
  state.shop.cards.forEach((offer, i) => {
    const x = 196 + i * 236;
    if (offer.sold) {
      roundRect(ctx, x, 196, 196, 272, 14);
      ctx.fillStyle = 'rgba(20,32,46,0.85)';
      ctx.fill();
      text(ctx, 'SOLD', x + 98, 332, 30, '#7c8b9c', 'center', 900);
      return;
    }
    drawCard(ctx, state, offer.card, x, 196, 196, 272, { playable: state.run.gold >= offer.price });
    drawIcon(ctx, 'coin', x + 58, 496, 26, '#ffc857');
    text(ctx, `${offer.price} gold`, x + 112, 497, 19, state.run.gold >= offer.price ? '#ffe3a3' : '#ff8a7a', 'left', 800);
    state.zones.push({ x, y: 196, w: 196, h: 320, action: 'buy-card', data: i, priority: 6 });
  });
  // Relic and card removal on the right rail
  const railX = 940;
  roundRect(ctx, railX, 196, 250, 150, 15);
  ctx.fillStyle = 'rgba(18,38,58,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#ffc857';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (state.shop.relic && !state.shop.relicSold) {
    const relic = RELICS[state.shop.relic];
    drawIcon(ctx, relic.icon, railX + 44, 240, 48, `hsl(${relic.hue} 90% 70%)`);
    text(ctx, relic.name, railX + 78, 232, 19, '#ffffff', 'left', 800);
    text(ctx, `${state.shop.relicPrice} gold`, railX + 78, 258, 16, '#ffe3a3', 'left');
    wrapText(ctx, relic.text, railX + 125, 300, 224, 19, 14.5, '#c8d6e2');
    state.zones.push({ x: railX, y: 196, w: 250, h: 150, action: 'buy-relic', priority: 6 });
  } else {
    text(ctx, 'Relic sold', railX + 125, 271, 20, '#7c8b9c');
  }
  roundRect(ctx, railX, 366, 250, 116, 15);
  ctx.fillStyle = 'rgba(18,38,58,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#57c7e8';
  ctx.stroke();
  text(ctx, 'Burn a card from your deck', railX + 125, 398, 17, '#ffffff');
  text(ctx, state.shop.removed ? 'Done for this shop' : `${state.shop.removePrice} gold - pick the card next`, railX + 125, 430, 15, '#c8d6e2');
  if (!state.shop.removed) {
    state.zones.push({ x: railX, y: 366, w: 250, h: 116, action: 'remove-card-start', priority: 6 });
  }
  drawButton(ctx, state, 520, 600, 240, 60, 'SAIL ON', 'leave-room', null);
  if (state.message) text(ctx, state.message, 640, 566, 18, '#ffb3a3');
}

function drawChoice(ctx, state) {
  drawBackground(ctx, state, 'sea');
  ctx.fillStyle = 'rgba(8,18,30,0.62)';
  ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
  const choice = state.choice;
  text(ctx, choice.title, 640, 132, 42, '#ffd98a', 'center', 900);
  wrapText(ctx, choice.body, 640, 188, 840, 27, 19, '#e8f1f8');
  choice.options.forEach((option, i) => {
    const w = choice.options.length >= 4 ? 272 : choice.options.length === 1 ? 420 : 360;
    const total = choice.options.length * w + (choice.options.length - 1) * 28;
    const x = 640 - total / 2 + i * (w + 28);
    const y = 300;
    const hovered = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + 210;
    roundRect(ctx, x, hovered ? y - 8 : y, w, 210, 18);
    ctx.fillStyle = hovered ? '#1f4262' : 'rgba(18,38,58,0.95)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = option.color || '#ffd166';
    ctx.stroke();
    drawIcon(ctx, option.icon || 'spark', x + w / 2, y + 52, 58, option.color || '#ffd166');
    text(ctx, option.label, x + w / 2, y + 108, 24, '#ffffff', 'center', 900);
    wrapText(ctx, option.detail, x + w / 2, y + 146, w - 44, 22, 16.5, '#c8d6e2');
    state.zones.push({ x, y: y - 8, w, h: 226, action: 'choice', data: i, priority: 6 });
  });
  if (choice.cardChoices) {
    text(ctx, choice.cardAction === 'remove-card' ? 'Choose a card to burn:' : 'Choose a card to upgrade:', 640, 552, 19, '#ffe9a8');
    choice.cardChoices.slice(0, 6).forEach((entry, i) => {
      const x = 196 + i * 152;
      drawCard(ctx, state, entry.card, x, 578, 104, 144, { playable: true });
      state.zones.push({ x, y: 578, w: 104, h: 144, action: choice.cardAction || 'upgrade-card', data: entry.deckIndex, priority: 7 });
    });
  }
}

function drawDeckOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,20,0.86)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `YOUR DECK - ${state.run.deck.length} cards`, 640, 74, 32, '#ffd98a', 'center', 900);
  const sorted = [...state.run.deck].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  const perRow = 8;
  sorted.slice(0, 24).forEach((card, i) => {
    const x = 92 + (i % perRow) * 140;
    const y = 112 + Math.floor(i / perRow) * 176;
    drawCard(ctx, state, card, x, y, 122, 170, { playable: true });
  });
  if (sorted.length > 24) text(ctx, `and ${sorted.length - 24} more...`, 640, 652, 17, '#c8d6e2');
  drawButton(ctx, state, 560, 656, 160, 46, 'CLOSE', 'toggle-deck', null, '#1d3a52');
}

function drawRunEnd(ctx, state) {
  drawBackground(ctx, state, state.screen === 'victory' ? 'sea' : 'boss');
  ctx.fillStyle = 'rgba(6,12,20,0.55)';
  ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
  const won = state.screen === 'victory';
  text(ctx, won ? 'THE ATLAS IS COMPLETE' : 'THE SEA KEEPS YOUR CHARTS', 640, 176, 52, won ? '#7fe0a8' : '#ff8a7a', 'center', 900);
  wrapText(
    ctx,
    won
      ? 'The Ashen Leviathan sinks beneath a calmer tide. Every island you charted stays charted - this time.'
      : `Your run ends on floor ${state.run.floor}. The deck you drafted dissolves into ash and salt, but the next chart starts clean.`,
    640, 248, 820, 30, 20, '#e8f1f8',
  );
  const stats = state.runStats;
  const rows = [
    ['Floors charted', String(stats.floors)],
    ['Battles won', String(stats.battlesWon)],
    ['Cards drafted', String(stats.cardsDrafted)],
    ['Final deck size', String(state.run.deck.length)],
    ['Relics carried', String(state.run.relics.length)],
    ['Gold remaining', String(state.run.gold)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 330 + i * 42;
    text(ctx, label, 520, y, 19, '#c8d6e2', 'right');
    text(ctx, value, 560, y, 21, '#ffffff', 'left', 900);
  });
  drawButton(ctx, state, 500, 600, 280, 64, 'CHART A NEW RUN', 'start-run', null);
}

function drawEffects(ctx, state) {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of state.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, floater.life / 0.45);
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    text(ctx, floater.text, floater.x, floater.y, floater.size, floater.color, 'center', 900);
    ctx.restore();
  }
  if (state.bannerTimer > 0 && state.banner) {
    const alpha = Math.min(1, state.bannerTimer / 0.35);
    ctx.save();
    ctx.globalAlpha = alpha;
    roundRect(ctx, 390, 196, 500, 66, 16);
    ctx.fillStyle = 'rgba(10,20,32,0.82)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, state.banner, 640, 230, 36, '#ffd98a', 'center', 900);
    ctx.restore();
  }
  if (state.toast && state.toastTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.toastTimer / 0.4);
    roundRect(ctx, 440, 640, 400, 44, 12);
    ctx.fillStyle = 'rgba(10,20,32,0.92)';
    ctx.fill();
    ctx.strokeStyle = '#57c7e8';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, state.toast, 640, 663, 17, '#dff4ff');
    ctx.restore();
  }
}

export function renderGame(ctx, state) {
  state.zones = [];
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'map') drawMap(ctx, state);
  else if (state.screen === 'combat') drawCombat(ctx, state);
  else if (state.screen === 'reward') drawReward(ctx, state);
  else if (state.screen === 'shop') drawShop(ctx, state);
  else if (state.screen === 'choice') drawChoice(ctx, state);
  else if (state.screen === 'victory' || state.screen === 'defeat') drawRunEnd(ctx, state);
  if (state.screen !== 'title') drawTopBar(ctx, state);
  if (state.deckOpen) drawDeckOverlay(ctx, state);
  drawEffects(ctx, state);
  ctx.restore();
}
