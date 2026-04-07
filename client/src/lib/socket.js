import { io } from 'socket.io-client'
import { getOrCreateAvatarId, getOrCreateDisplayName, getOrCreateUserId } from './id'

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'https://tutedude-2glx.onrender.com'

export function createSocket() {
  const socket = io(SERVER_URL, {
    transports: ['websocket'],
  })

  socket.on('connect', () => {
    socket.emit('session:hello', {
      userId: getOrCreateUserId(),
      avatarId: getOrCreateAvatarId(),
      displayName: getOrCreateDisplayName(),
    })
  })

  return socket
}

