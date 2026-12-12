// The run map: a branching chart of nine floors that ends at the Ashen Leviathan.
// Rows run bottom (floor 1) to top (the boss). Each room links to one or two rooms
// on the next floor, so every run asks the player to choose a road: safe rests and
// shops, or elites and treasure for a stronger deck.

export const ROOM_INFO = {
  battle: { label: 'Battle', icon: 'sword', color: '#ff8a66' },
  elite: { label: 'Elite', icon: 'skull', color: '#ff5d47' },
  rest: { label: 'Rest', icon: 'lantern', color: '#7fe0a8' },
  shop: { label: 'Shop', icon: 'coin', color: '#ffc857' },
  treasure: { label: 'Treasure', icon: 'chest', color: '#ffd97a' },
  shrine: { label: 'Shrine', icon: 'spark', color: '#b388ff' },
  boss: { label: 'BOSS', icon: 'skull', color: '#ff3860' },
};

function roomTypeFor(floor, rng) {
  if (floor === 1) return 'battle';
  if (floor === 8) return rng() < 0.7 ? 'rest' : 'shop';
  if (floor === 4) return rng() < 0.5 ? 'treasure' : 'elite';
  const roll = rng();
  if (roll < 0.42) return 'battle';
  if (roll < 0.56) return 'elite';
  if (roll < 0.68) return 'rest';
  if (roll < 0.80) return 'shop';
  if (roll < 0.90) return 'shrine';
  return 'treasure';
}

export function generateRunMap(rng) {
  const floors = [];
  const floorCount = 8;
  for (let floor = 1; floor <= floorCount; floor += 1) {
    const width = floor === 1 ? 3 : 3 + Math.floor(rng() * 2);
    const rooms = [];
    for (let i = 0; i < width; i += 1) {
      rooms.push({
        id: `f${floor}r${i}`,
        floor,
        index: i,
        type: roomTypeFor(floor, rng),
        x: width === 1 ? 0.5 : 0.14 + (0.72 * i) / (width - 1) + (rng() - 0.5) * 0.05,
        links: [],
        visited: false,
      });
    }
    // Guarantee at least one rest and one shop somewhere in the middle floors.
    if (floor === 5) rooms[0].type = 'rest';
    if (floor === 6) rooms[rooms.length - 1].type = 'shop';
    floors.push(rooms);
  }
  const boss = {
    id: 'boss', floor: 9, index: 0, type: 'boss', x: 0.5, links: [], visited: false,
  };
  floors.push([boss]);

  for (let f = 0; f < floors.length - 1; f += 1) {
    const here = floors[f];
    const next = floors[f + 1];
    for (const room of here) {
      const sorted = [...next].sort((a, b) => Math.abs(a.x - room.x) - Math.abs(b.x - room.x));
      room.links.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) room.links.push(sorted[1].id);
    }
    // Every room above must be reachable from somewhere below.
    for (const target of next) {
      if (!here.some((room) => room.links.includes(target.id))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.links.push(target.id);
      }
    }
  }
  return floors;
}

export function findRoom(floors, roomId) {
  for (const row of floors) {
    const found = row.find((room) => room.id === roomId);
    if (found) return found;
  }
  return null;
}

// Rooms the player may sail to next: the whole first floor at the start,
// then whatever the current room links to.
export function reachableRooms(floors, currentRoomId) {
  if (!currentRoomId) return floors[0].map((room) => room.id);
  const current = findRoom(floors, currentRoomId);
  return current ? [...current.links] : [];
}
