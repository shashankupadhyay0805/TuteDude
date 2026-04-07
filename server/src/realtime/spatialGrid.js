function keyOf(ix, iy) {
  return `${ix},${iy}`
}

export class SpatialGrid {
  constructor(cellSize) {
    this.cellSize = cellSize
    this.cells = new Map() // key -> Set<userId>
    this.userCell = new Map() // userId -> key
  }

  _cellIndex(x) {
    return Math.floor(x / this.cellSize)
  }

  upsert(userId, x, y) {
    const ix = this._cellIndex(x)
    const iy = this._cellIndex(y)
    const k = keyOf(ix, iy)
    const prev = this.userCell.get(userId)
    if (prev === k) return

    if (prev) {
      const set = this.cells.get(prev)
      if (set) {
        set.delete(userId)
        if (set.size === 0) this.cells.delete(prev)
      }
    }

    let set = this.cells.get(k)
    if (!set) {
      set = new Set()
      this.cells.set(k, set)
    }
    set.add(userId)
    this.userCell.set(userId, k)
  }

  remove(userId) {
    const prev = this.userCell.get(userId)
    if (!prev) return
    const set = this.cells.get(prev)
    if (set) {
      set.delete(userId)
      if (set.size === 0) this.cells.delete(prev)
    }
    this.userCell.delete(userId)
  }

  candidateIdsNear(x, y) {
    const ix = this._cellIndex(x)
    const iy = this._cellIndex(y)

    const out = new Set()
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const k = keyOf(ix + dx, iy + dy)
        const set = this.cells.get(k)
        if (!set) continue
        for (const id of set) out.add(id)
      }
    }
    return out
  }
}

