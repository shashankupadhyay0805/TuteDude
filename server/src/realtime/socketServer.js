import { Server } from 'socket.io'
import { env } from '../config/env.js'
import { PresenceStore } from './presenceStore.js'
import { ProximityEngine } from './proximityEngine.js'
import { UserSession } from '../models/UserSession.js'

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function randomSpawn() {
  return {
    x: Math.floor(Math.random() * env.WORLD_WIDTH),
    y: Math.floor(Math.random() * env.WORLD_HEIGHT),
  }
}

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    },
    transports: ['websocket'],
  })

  const presence = new PresenceStore({
    worldWidth: env.WORLD_WIDTH,
    worldHeight: env.WORLD_HEIGHT,
    proximityRadius: env.PROXIMITY_RADIUS,
  })
  const proximity = new ProximityEngine({ presence })

  const socketsByUserId = new Map() // userId -> socket.id
  const userIdBySocketId = new Map() // socket.id -> userId

  function getSocketId(userId) {
    return socketsByUserId.get(userId)
  }

  function safeEmitToUser(userId, event, payload) {
    const sid = getSocketId(userId)
    if (!sid) return
    io.to(sid).emit(event, payload)
  }

  function joinPairRoom(userId, peerId, roomId) {
    const s1 = getSocketId(userId)
    const s2 = getSocketId(peerId)
    if (s1) io.sockets.sockets.get(s1)?.join(roomId)
    if (s2) io.sockets.sockets.get(s2)?.join(roomId)
  }

  function leavePairRoom(userId, peerId, roomId) {
    const s1 = getSocketId(userId)
    const s2 = getSocketId(peerId)
    if (s1) io.sockets.sockets.get(s1)?.leave(roomId)
    if (s2) io.sockets.sockets.get(s2)?.leave(roomId)
  }

  function syncEdgesFor(userId) {
    const { joined, left } = proximity.recomputeFor(userId)

    for (const { peerId, roomId } of joined) {
      joinPairRoom(userId, peerId, roomId)
      safeEmitToUser(userId, 'proximity:connected', { peerId, roomId })
      safeEmitToUser(peerId, 'proximity:connected', { peerId: userId, roomId })
    }
    for (const { peerId, roomId } of left) {
      leavePairRoom(userId, peerId, roomId)
      safeEmitToUser(userId, 'proximity:disconnected', { peerId, roomId })
      safeEmitToUser(peerId, 'proximity:disconnected', { peerId: userId, roomId })
    }
  }

  io.on('connection', (socket) => {
    socket.on('session:hello', async ({ userId, avatarId, displayName }) => {
      if (typeof userId !== 'string' || userId.length < 6) {
        socket.emit('error:bad_session', { message: 'Invalid userId' })
        socket.disconnect(true)
        return
      }

      const av = Number.isInteger(avatarId) && avatarId >= 0 && avatarId <= 4 ? avatarId : 0
      const dn =
        typeof displayName === 'string' ? displayName.trim().slice(0, 24) || null : null

      const existingSid = socketsByUserId.get(userId)
      if (existingSid && existingSid !== socket.id) {
        io.to(existingSid).emit('session:replaced', { reason: 'New connection opened' })
        io.sockets.sockets.get(existingSid)?.disconnect(true)
      }

      const now = Date.now()
      const spawn = randomSpawn()

      socketsByUserId.set(userId, socket.id)
      userIdBySocketId.set(socket.id, userId)

      const me = presence.addOrReplace({
        userId,
        socketId: socket.id,
        x: spawn.x,
        y: spawn.y,
        nowMs: now,
      })
      me.avatarId = av
      me.displayName = dn

      UserSession.updateOne(
        { userId },
        { $set: { lastSeenAt: new Date(), lastPosition: { x: me.x, y: me.y } } },
        { upsert: true }
      ).catch(() => {})

      socket.emit('state:snapshot', {
        me: { userId, x: me.x, y: me.y, avatarId: me.avatarId, displayName: me.displayName },
        world: { width: env.WORLD_WIDTH, height: env.WORLD_HEIGHT, radius: env.PROXIMITY_RADIUS },
        users: presence.allUsersSnapshot().filter((u) => u.userId !== userId),
      })

      socket.broadcast.emit('user:joined', {
        userId,
        x: me.x,
        y: me.y,
        avatarId: me.avatarId,
        displayName: me.displayName,
      })

      syncEdgesFor(userId)
      for (const candId of presence.candidatesFor(userId)) {
        if (candId !== userId) syncEdgesFor(candId)
      }
    })

    socket.on('move:update', ({ x, y }) => {
      const userId = userIdBySocketId.get(socket.id)
      if (!userId) return

      const now = Date.now()
      const nx = clamp(Number(x) || 0, 0, env.WORLD_WIDTH)
      const ny = clamp(Number(y) || 0, 0, env.WORLD_HEIGHT)

      const u = presence.updatePosition(userId, nx, ny, now)
      if (!u) return

      socket.broadcast.emit('user:moved', { userId, x: u.x, y: u.y })

      syncEdgesFor(userId)
      for (const candId of presence.candidatesFor(userId)) {
        if (candId !== userId) syncEdgesFor(candId)
      }
    })

    socket.on('chat:message', ({ roomId, message }) => {
      const userId = userIdBySocketId.get(socket.id)
      if (!userId) return
      if (typeof roomId !== 'string' || !roomId.startsWith('pair:')) return
      if (typeof message !== 'string') return
      const text = message.trim()
      if (!text || text.length > 500) return
      if (!socket.rooms.has(roomId)) return

      io.to(roomId).emit('chat:message', {
        roomId,
        fromUserId: userId,
        message: text,
        ts: Date.now(),
      })
    })

    socket.on('disconnect', () => {
      const userId = userIdBySocketId.get(socket.id)
      if (!userId) return

      userIdBySocketId.delete(socket.id)
      socketsByUserId.delete(userId)

      const u = presence.remove(userId)
      if (!u) return

      socket.broadcast.emit('user:left', { userId })

      for (const peerId of u.nearby) {
        safeEmitToUser(peerId, 'proximity:disconnected', {
          peerId: userId,
          roomId: `pair:${peerId < userId ? peerId : userId}:${peerId < userId ? userId : peerId}`,
        })
        syncEdgesFor(peerId)
      }

      UserSession.updateOne(
        { userId },
        { $set: { lastSeenAt: new Date(), lastPosition: { x: u.x, y: u.y } } },
        { upsert: true }
      ).catch(() => {})
    })
  })

  return { io }
}

