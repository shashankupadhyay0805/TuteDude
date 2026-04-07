export function pairRoomId(a, b) {
  return a < b ? `pair:${a}:${b}` : `pair:${b}:${a}`
}

