export const ROOMS = [
  { id: 'room-1', name: 'Room 1', x: 2200, y: 260, w: 1500, h: 800 },
  { id: 'room-2', name: 'Room 2', x: 200, y: 260, w: 1700, h: 800 },
]

export function roomIdForPosition(x, y) {
  for (const r of ROOMS) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id
  }
  return null
}

