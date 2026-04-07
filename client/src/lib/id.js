export function getOrCreateUserId() {
  const key = 'virtual_cosmos_user_id'
  const existing = localStorage.getItem(key)
  if (existing) return existing
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `u_${Math.random().toString(16).slice(2)}_${Date.now()}`
  localStorage.setItem(key, id)
  return id
}

export function getOrCreateAvatarId() {
  const key = 'virtual_cosmos_avatar_id'
  const existing = localStorage.getItem(key)
  if (existing !== null) {
    const n = Number(existing)
    if (Number.isInteger(n) && n >= 0 && n <= 4) return n
  }
  const n = Math.floor(Math.random() * 5)
  localStorage.setItem(key, String(n))
  return n
}

export function setAvatarId(avatarId) {
  const n = Number(avatarId)
  if (!Number.isInteger(n) || n < 0 || n > 4) return false
  localStorage.setItem('virtual_cosmos_avatar_id', String(n))
  return true
}

export function getOrCreateDisplayName() {
  const key = 'virtual_cosmos_display_name'
  const existing = localStorage.getItem(key)
  if (existing) return existing
  const fallback = `User ${Math.floor(Math.random() * 9000) + 1000}`
  localStorage.setItem(key, fallback)
  return fallback
}

export function setDisplayName(name) {
  const n = typeof name === 'string' ? name.trim().slice(0, 24) : ''
  if (!n) return false
  localStorage.setItem('virtual_cosmos_display_name', n)
  return true
}

