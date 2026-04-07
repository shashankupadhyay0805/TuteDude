import { SpatialGrid } from './spatialGrid.js'

export class PresenceStore {
  constructor({ worldWidth, worldHeight, proximityRadius }) {
    this.worldWidth = worldWidth
    this.worldHeight = worldHeight
    this.proximityRadius = proximityRadius
    this.proximityRadiusSq = proximityRadius * proximityRadius

    // Grid size ~= radius keeps candidate checks small.
    this.grid = new SpatialGrid(proximityRadius)

    // userId -> { userId, socketId, x, y, avatarId, displayName, nearby:Set<userId>, updatedAtMs:number }
    this.users = new Map()
  }

  get(userId) {
    return this.users.get(userId)
  }

  allUsersSnapshot() {
    const out = []
    for (const u of this.users.values()) {
      out.push({
        userId: u.userId,
        x: u.x,
        y: u.y,
        avatarId: u.avatarId ?? 0,
        displayName: u.displayName ?? null,
      })
    }
    return out
  }

  addOrReplace({ userId, socketId, x, y, nowMs }) {
    const existing = this.users.get(userId)
    if (existing) {
      existing.socketId = socketId
      existing.x = x
      existing.y = y
      existing.updatedAtMs = nowMs
      this.grid.upsert(userId, x, y)
      return existing
    }

    const u = {
      userId,
      socketId,
      x,
      y,
      avatarId: 0,
      displayName: null,
      nearby: new Set(),
      updatedAtMs: nowMs,
    }
    this.users.set(userId, u)
    this.grid.upsert(userId, x, y)
    return u
  }

  updatePosition(userId, x, y, nowMs) {
    const u = this.users.get(userId)
    if (!u) return null
    u.x = x
    u.y = y
    u.updatedAtMs = nowMs
    this.grid.upsert(userId, x, y)
    return u
  }

  remove(userId) {
    const u = this.users.get(userId)
    if (!u) return null
    this.users.delete(userId)
    this.grid.remove(userId)
    return u
  }

  candidatesFor(userId) {
    const u = this.users.get(userId)
    if (!u) return new Set()
    return this.grid.candidateIdsNear(u.x, u.y)
  }

  inProximity(a, b) {
    const dx = a.x - b.x
    const dy = a.y - b.y
    return dx * dx + dy * dy < this.proximityRadiusSq
  }
}

