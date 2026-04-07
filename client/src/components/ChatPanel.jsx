import { useEffect, useMemo, useRef, useState } from 'react'

function roomForPair(a, b) {
  return a < b ? `pair:${a}:${b}` : `pair:${b}:${a}`
}

export default function ChatPanel({ socket, meUserId, nearbyUserIds, resolveName }) {
  const [activePeer, setActivePeer] = useState(nearbyUserIds[0] ?? null)
  const [draft, setDraft] = useState('')
  const [messagesByRoom, setMessagesByRoom] = useState(() => new Map())
  const listRef = useRef(null)

  useEffect(() => {
    if (!activePeer && nearbyUserIds.length) setActivePeer(nearbyUserIds[0])
    if (activePeer && !nearbyUserIds.includes(activePeer)) {
      setActivePeer(nearbyUserIds[0] ?? null)
    }
  }, [activePeer, nearbyUserIds])

  const activeRoomId = useMemo(() => {
    if (!meUserId || !activePeer) return null
    return roomForPair(meUserId, activePeer)
  }, [meUserId, activePeer])

  const activeMessages = useMemo(() => {
    if (!activeRoomId) return []
    return messagesByRoom.get(activeRoomId) ?? []
  }, [activeRoomId, messagesByRoom])

  useEffect(() => {
    const onMsg = (m) => {
      setMessagesByRoom((prev) => {
        const next = new Map(prev)
        const arr = next.get(m.roomId) ?? []
        next.set(m.roomId, [...arr, m])
        return next
      })
    }
    socket.on('chat:message', onMsg)
    return () => socket.off('chat:message', onMsg)
  }, [socket])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [activeRoomId, activeMessages.length])

  const send = () => {
    if (!activeRoomId) return
    const text = draft.trim()
    if (!text) return
    socket.emit('chat:message', { roomId: activeRoomId, message: text })
    setDraft('')
  }

  const enabled = nearbyUserIds.length > 0

  return (
    <div className="pointer-events-auto flex h-full flex-col border-l border-white/10 bg-black/40 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="text-sm font-semibold text-gray-100">Chat</div>
        <div className="text-xs text-gray-400">{enabled ? `${nearbyUserIds.length} nearby` : ''}</div>
      </div>

      <div className="flex gap-2 overflow-x-auto px-3 pb-2">
        {enabled
          ? nearbyUserIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePeer(id)}
                className={[
                  'shrink-0 rounded-md px-2.5 py-1 text-xs',
                  id === activePeer
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30'
                    : 'bg-white/5 text-gray-200 hover:bg-white/10',
                ].join(' ')}
              >
                {resolveName ? resolveName(id) : id.slice(0, 8)}
              </button>
            ))
          : null}
      </div>

      <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto px-4 py-3 text-sm">
        {enabled && activeMessages.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-gray-300">
            This is the beginning of your chat with{' '}
            <span className="text-emerald-200">
              @{activePeer ? (resolveName ? resolveName(activePeer) : activePeer.slice(0, 8)) : 'Unknown'}
            </span>
            .
          </div>
        ) : null}

        {activeMessages.map((m) => (
          <div
            key={m.ts + ':' + m.fromUserId}
            className={m.fromUserId === meUserId ? 'text-right' : 'text-left'}
          >
            <div className="inline-block max-w-[88%] rounded-2xl bg-white/6 px-3 py-2 text-gray-100 ring-1 ring-white/10">
              <div className="text-[11px] text-gray-400">
                {m.fromUserId === meUserId
                  ? 'You'
                  : resolveName
                    ? resolveName(m.fromUserId)
                    : m.fromUserId.slice(0, 8)}
              </div>
              <div className="whitespace-pre-wrap break-words">{m.message}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 border-t border-white/10 p-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send()
          }}
          disabled={!enabled}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-gray-100 outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
          placeholder={enabled ? 'Message…' : 'Get closer to chat'}
        />
        <button
          type="button"
          onClick={send}
          disabled={!enabled}
          className="rounded-xl bg-emerald-500/20 px-3 py-2 text-sm font-medium text-emerald-200 ring-1 ring-emerald-400/30 hover:bg-emerald-500/25 disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  )
}

