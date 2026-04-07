import { pairRoomId } from './rooms.js'

function setDiff(a, b) {
  const out = new Set()
  for (const v of a) if (!b.has(v)) out.add(v)
  return out
}

export class ProximityEngine {
  constructor({ presence }) {
    this.presence = presence
  }

  /**
   * Efficient proximity: grid candidates + squared distance, then diff adjacency sets.
   */
  recomputeFor(userId) {
    const me = this.presence.get(userId)
    if (!me) return { joined: [], left: [] }

    const candidates = this.presence.candidatesFor(userId)
    const nextNearby = new Set()

    for (const otherId of candidates) {
      if (otherId === userId) continue
      const other = this.presence.get(otherId)
      if (!other) continue
      if (this.presence.inProximity(me, other)) nextNearby.add(otherId)
    }

    const prevNearby = me.nearby
    const joinedIds = setDiff(nextNearby, prevNearby)
    const leftIds = setDiff(prevNearby, nextNearby)

    me.nearby = nextNearby

    const joined = []
    for (const peerId of joinedIds) joined.push({ peerId, roomId: pairRoomId(userId, peerId) })

    const left = []
    for (const peerId of leftIds) left.push({ peerId, roomId: pairRoomId(userId, peerId) })

    return { joined, left }
  }
}

