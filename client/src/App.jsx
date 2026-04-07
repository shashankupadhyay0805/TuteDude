import { useEffect, useMemo, useState } from 'react'
import { createSocket } from './lib/socket'
import {
  getOrCreateAvatarId,
  getOrCreateDisplayName,
  getOrCreateUserId,
  setAvatarId,
  setDisplayName,
} from './lib/id'
import WorldCanvas from './game/WorldCanvas'
import ChatPanel from './components/ChatPanel'
import Avatar from './components/Avatar'
import AvatarPicker from './components/AvatarPicker'
import { ROOMS, roomIdForPosition } from './game/rooms'

export default function App() {
  const meUserId = useMemo(() => getOrCreateUserId(), [])
  const [meAvatarId, setMeAvatarId] = useState(() => getOrCreateAvatarId())
  const [meName, setMeName] = useState(() => getOrCreateDisplayName())
  const [pickerOpen, setPickerOpen] = useState(false)

  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [connectError, setConnectError] = useState(null)
  const [nearby, setNearby] = useState([])
  const [users, setUsers] = useState(() => new Map())
  const [mePos, setMePos] = useState({ x: 0, y: 0 })

  const resolveName = useMemo(() => {
    return (userId) => {
      if (!userId) return 'Unknown'
      if (userId === meUserId) return meName || 'You'
      const u = users.get(userId)
      const n = typeof u?.displayName === 'string' ? u.displayName.trim() : ''
      return n || userId.slice(0, 8)
    }
  }, [meName, meUserId, users])

  useEffect(() => {
    const s = createSocket()
    setSocket(s)
    setConnected(s.connected)

    const onConnect = () => {
      setConnectError(null)
      setConnected(true)
    }
    const onDisconnect = () => setConnected(false)
    const onConnectError = (err) => {
      setConnectError(err?.message ?? String(err))
      setConnected(false)
    }

    s.on('connect', onConnect)
    s.on('disconnect', onDisconnect)
    s.on('connect_error', onConnectError)

    const onSnapshot = ({ me, users: others }) => {
      if (me?.avatarId !== undefined) setMeAvatarId(Number(me.avatarId) || 0)
      if (typeof me?.displayName === 'string' && me.displayName.trim()) setMeName(me.displayName)
      if (typeof me?.x === 'number' && typeof me?.y === 'number') setMePos({ x: me.x, y: me.y })

      setUsers(() => {
        const next = new Map()
        for (const u of others || [])
          next.set(u.userId, {
            userId: u.userId,
            avatarId: u.avatarId ?? 0,
            displayName: u.displayName ?? null,
            x: u.x ?? 0,
            y: u.y ?? 0,
          })
        return next
      })
    }

    const onUserJoined = ({ userId, avatarId, displayName }) => {
      setUsers((prev) => {
        const next = new Map(prev)
        next.set(userId, { userId, avatarId: avatarId ?? 0, displayName: displayName ?? null, x: 0, y: 0 })
        return next
      })
    }

    const onUserLeft = ({ userId }) => {
      setUsers((prev) => {
        const next = new Map(prev)
        next.delete(userId)
        return next
      })
      setNearby((prev) => prev.filter((id) => id !== userId))
    }

    const onUserMoved = ({ userId, x, y }) => {
      setUsers((prev) => {
        const next = new Map(prev)
        const u = next.get(userId)
        if (!u) return prev
        next.set(userId, { ...u, x, y })
        return next
      })
    }

    s.on('state:snapshot', onSnapshot)
    s.on('user:joined', onUserJoined)
    s.on('user:left', onUserLeft)
    s.on('user:moved', onUserMoved)

    const onNear = ({ peerId }) =>
      setNearby((prev) => (prev.includes(peerId) ? prev : [...prev, peerId]))
    const onFar = ({ peerId }) => setNearby((prev) => prev.filter((id) => id !== peerId))
    s.on('proximity:connected', onNear)
    s.on('proximity:disconnected', onFar)

    return () => {
      s.off('connect', onConnect)
      s.off('disconnect', onDisconnect)
      s.off('connect_error', onConnectError)
      s.off('state:snapshot', onSnapshot)
      s.off('user:joined', onUserJoined)
      s.off('user:left', onUserLeft)
      s.off('user:moved', onUserMoved)
      s.off('proximity:connected', onNear)
      s.off('proximity:disconnected', onFar)
      s.close()
      setSocket(null)
    }
  }, [])

  const roomCounts = useMemo(() => {
    const counts = Object.fromEntries(ROOMS.map((r) => [r.id, 0]))
    const meRoom = roomIdForPosition(mePos.x, mePos.y)
    if (meRoom) counts[meRoom]++
    for (const u of users.values()) {
      const rid = roomIdForPosition(u.x ?? 0, u.y ?? 0)
      if (rid) counts[rid]++
    }
    return counts
  }, [mePos.x, mePos.y, users])

  return (
    <div className="h-full w-full bg-[#060816]">
      <div className="flex h-full w-full flex-col">
        <div className="flex h-14 items-center justify-between border-b border-white/10 bg-black/30 px-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 ring-1 ring-white/10">
              <div className="h-4 w-4 rounded-full bg-emerald-400/70" />
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-100">Space</div>
              <div className="text-[11px] text-gray-400">Virtual Cosmos</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={[
                'rounded-full px-3 py-1 text-xs ring-1',
                connected
                  ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/25'
                  : 'bg-rose-500/10 text-rose-200 ring-rose-400/25',
              ].join(' ')}
            >
              {connected ? 'Connected' : 'Offline'}
            </div>
            <div className="text-xs text-gray-400">id: {meUserId.slice(0, 8)}</div>
          </div>
        </div>

        {connectError ? (
          <div className="border-b border-rose-500/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-100">
            Socket error: {connectError}
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1">
          <div className="relative min-w-0 flex-1">
            <div className="absolute inset-0">
              {socket ? (
                <WorldCanvas socket={socket} onMePosition={setMePos} />
              ) : (
                <div className="absolute inset-0 grid place-items-center text-sm text-gray-300">
                  Connecting…
                </div>
              )}
            </div>

            <div className="pointer-events-none absolute left-4 top-4 flex gap-3">
              <div className="pointer-events-auto rounded-xl bg-black/40 p-3 ring-1 ring-white/10 backdrop-blur">
                <div className="text-sm font-semibold text-gray-100">Virtual Cosmos</div>
                <div className="text-xs text-gray-300">Nearby: {nearby.length}</div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!connected) return
                      setPickerOpen(true)
                    }}
                    className="pointer-events-auto"
                    title={connected ? 'Change avatar' : 'Connect to change avatar'}
                  >
                    <Avatar userId={meUserId} avatarId={meAvatarId} online={connected} />
                  </button>
                  {Array.from(users.keys())
                    .slice(0, 3)
                    .map((id) => {
                      const u = users.get(id)
                      return <Avatar key={id} userId={id} avatarId={u?.avatarId ?? 0} online />
                    })}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    value={meName}
                    onChange={(e) => setMeName(e.target.value)}
                    onBlur={() => {
                      if (!connected) return
                      if (!setDisplayName(meName)) return
                      socket?.disconnect()
                      socket?.connect()
                    }}
                    className="pointer-events-auto w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-xs text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/30"
                    placeholder="Your name"
                  />
                </div>
                <div className="mt-2 text-[11px] text-gray-400">Online: {users.size + 1}</div>
              </div>

              <div className="inline-flex h-fit w-fit flex-col gap-2 rounded-xl bg-black/30 p-2 ring-1 ring-white/10 backdrop-blur">
                <div className="px-1 text-xs font-medium text-gray-200">Rooms</div>
                <div className="grid gap-1 text-xs text-gray-300">
                  <div className="rounded-lg bg-white/5 px-2 py-1 ring-1 ring-white/10">
                    Room 1 - {roomCounts['room-1'] ?? 0}
                  </div>
                  <div className="rounded-lg bg-white/5 px-2 py-1 ring-1 ring-white/10">
                    Room 2 - {roomCounts['room-2'] ?? 0}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {connected && socket && nearby.length > 0 ? (
            <div className="w-[360px] shrink-0 border-l border-white/10 bg-black/20">
              <ChatPanel socket={socket} meUserId={meUserId} nearbyUserIds={nearby} resolveName={resolveName} />
            </div>
          ) : null}
        </div>
      </div>

      <AvatarPicker
        open={pickerOpen}
        selectedAvatarId={meAvatarId}
        onClose={() => setPickerOpen(false)}
        onSelect={(id) => {
          setMeAvatarId(id)
          setAvatarId(id)
          setPickerOpen(false)
          socket?.disconnect()
          socket?.connect()
        }}
      />
    </div>
  )
}
