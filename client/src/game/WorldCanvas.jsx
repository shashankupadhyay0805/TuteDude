import { useEffect, useMemo, useRef, useState } from 'react'
import * as PIXI from 'pixi.js'
import { COLORS } from './constants'
import { useKeyboard } from './useKeyboard'
import { AVATARS, getAvatar } from '../lib/avatarCatalog'
import { ROOMS } from './rooms'

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function nowMs() {
  return performance.now()
}

export default function WorldCanvas({ socket, onMePosition }) {
  const hostRef = useRef(null)
  const appRef = useRef(null)

  const keyboardPressed = useKeyboard()

  const meRef = useRef({ userId: null, x: 0, y: 0, avatarId: 0, displayName: null })
  const worldRef = useRef({ width: 4000, height: 2400, radius: 180 })

  // userId -> { x, y, tx, ty, lastNetAtMs, container, sprite, nameTag, avatarId, displayName }
  const othersRef = useRef(new Map())

  const [initError, setInitError] = useState(null)
  const [nearby, setNearby] = useState([])
  const nearbyRef = useRef([])

  const lastSentMoveAtRef = useRef(0)

  useEffect(() => {
    if (!hostRef.current) return

    // React StrictMode mounts effects twice in dev. Clear any stale Pixi objects
    // so remote avatars aren't "remembered" with containers from a destroyed world.
    for (const [, entry] of othersRef.current.entries()) {
      try {
        entry.container?.destroy?.({ children: true })
      } catch {
        // ignore
      }
    }
    othersRef.current.clear()
    nearbyRef.current = []
    setNearby([])

    const app = new PIXI.Application()
    appRef.current = app

    let destroyed = false
    ;(async () => {
      try {
        await app.init({
          backgroundColor: COLORS.bg,
          antialias: true,
          resizeTo: hostRef.current,
          autoDensity: true,
          resolution: window.devicePixelRatio || 1,
        })
        if (destroyed) return
        hostRef.current.appendChild(app.canvas)
      } catch (e) {
        if (!destroyed) setInitError(e instanceof Error ? e.message : String(e))
        return
      }

      const stage = app.stage
      stage.eventMode = 'none'

      const world = new PIXI.Container()
      stage.addChild(world)

      const mapGfx = new PIXI.Graphics()
      world.addChild(mapGfx)

      // Cache avatar textures (SVG -> Image -> Texture) + fallback.
      const avatarTextureById = new Map()
      const fallbackTexture = (() => {
        const g = new PIXI.Graphics()
        g.circle(32, 32, 30).fill({ color: 0x1f2937, alpha: 1 })
        g.circle(32, 32, 28).stroke({ color: 0xffffff, width: 2, alpha: 0.12 })
        return app.renderer.generateTexture(g)
      })()

      const svgToDataUrl = (svg) => {
        const b64 = btoa(unescape(encodeURIComponent(svg)))
        return `data:image/svg+xml;base64,${b64}`
      }

      const loadTextureFromSvg = async (svg) => {
        const img = new Image()
        img.decoding = 'async'
        img.src = svgToDataUrl(svg)
        try {
          await img.decode()
        } catch {
          await new Promise((res, rej) => {
            img.onload = () => res()
            img.onerror = () => rej(new Error('avatar_image_load_failed'))
          })
        }
        return PIXI.Texture.from(img)
      }

      await Promise.all(
        AVATARS.map(async (a) => {
          try {
            const tex = await loadTextureFromSvg(a.svg)
            avatarTextureById.set(a.id, tex)
          } catch {
            avatarTextureById.set(a.id, fallbackTexture)
          }
        })
      )

      const getAvatarTexture = (avatarId) => {
        const n = Number(avatarId) || 0
        const key = n >= 0 && n <= 4 ? n : 0
        return avatarTextureById.get(key) ?? fallbackTexture
      }

      const makeNameTag = (text) => {
        const c = new PIXI.Container()
        const bg = new PIXI.Graphics()
        const label = new PIXI.Text({
          text,
          style: new PIXI.TextStyle({
            fontFamily: 'system-ui, Segoe UI, Roboto, Arial, sans-serif',
            fontSize: 12,
            fill: 0xe5e7eb,
          }),
        })
        label.anchor.set(0.5, 0.5)

        const padX = 10
        const padY = 6
        const w = Math.max(64, label.width + padX * 2)
        const h = label.height + padY * 2
        bg.roundRect(-w / 2, -h / 2, w, h, 12)
          .fill({ color: 0x000000, alpha: 0.35 })
          .stroke({ color: 0xffffff, width: 1, alpha: 0.08 })

        c.addChild(bg)
        c.addChild(label)
        c.__bg = bg
        c.__label = label
        return c
      }

      const setNameTagText = (tagContainer, text) => {
        const label = tagContainer.__label
        const bg = tagContainer.__bg
        label.text = text
        const padX = 10
        const padY = 6
        const w = Math.max(64, label.width + padX * 2)
        const h = label.height + padY * 2
        bg.clear()
        bg.roundRect(-w / 2, -h / 2, w, h, 12)
          .fill({ color: 0x000000, alpha: 0.35 })
          .stroke({ color: 0xffffff, width: 1, alpha: 0.08 })
      }

      const meContainer = new PIXI.Container()
      world.addChild(meContainer)
      const meSprite = new PIXI.Sprite(getAvatarTexture(0))
      meSprite.anchor.set(0.5, 0.5)
      meSprite.width = 52
      meSprite.height = 52
      meSprite.roundPixels = true
      meContainer.addChild(meSprite)
      const meNameTag = makeNameTag('You')
      meNameTag.position.set(0, 44)
      meContainer.addChild(meNameTag)

      const radiusGfx = new PIXI.Graphics()
      world.addChild(radiusGfx)

      const roomLabels = new PIXI.Container()
      world.addChild(roomLabels)

      const drawMap = () => {
        mapGfx.clear()

        mapGfx.rect(0, 0, worldRef.current.width, worldRef.current.height).fill({
          color: 0x070a14,
          alpha: 1,
        })

        const step = 120
        for (let x = 0; x <= worldRef.current.width; x += step) {
          mapGfx
            .moveTo(x, 0)
            .lineTo(x, worldRef.current.height)
            .stroke({ color: 0x0b1224, width: 1, alpha: 0.22 })
        }
        for (let y = 0; y <= worldRef.current.height; y += step) {
          mapGfx
            .moveTo(0, y)
            .lineTo(worldRef.current.width, y)
            .stroke({ color: 0x0b1224, width: 1, alpha: 0.22 })
        }

        roomLabels.removeChildren()
        for (const r of ROOMS) {
          mapGfx
            .roundRect(r.x, r.y, r.w, r.h, 18)
            .fill({ color: 0x0a1022, alpha: 0.55 })
            .stroke({ color: 0x111a33, width: 2, alpha: 0.75 })

          const labelBg = new PIXI.Graphics()
          labelBg
            .roundRect(r.x + 12, r.y + 12, 90, 28, 10)
            .fill({ color: 0x000000, alpha: 0.35 })
            .stroke({ color: 0xffffff, width: 1, alpha: 0.08 })
          roomLabels.addChild(labelBg)

          const text = new PIXI.Text({
            text: r.name,
            style: new PIXI.TextStyle({
              fontFamily: 'system-ui, Segoe UI, Roboto, Arial, sans-serif',
              fontSize: 12,
              fill: 0xe5e7eb,
            }),
          })
          text.position.set(r.x + 22, r.y + 18)
          roomLabels.addChild(text)
        }
      }

      const drawMe = () => {
        meContainer.position.set(meRef.current.x, meRef.current.y)
      }

      const drawRadius = () => {
        radiusGfx.clear()
        radiusGfx
          .circle(meRef.current.x, meRef.current.y, worldRef.current.radius)
          .stroke({ color: 0x1f2937, width: 2, alpha: 0.7 })
      }

      const ensureOther = (userId) => {
        let entry = othersRef.current.get(userId)
        if (entry) return entry

        const container = new PIXI.Container()
        world.addChild(container)

        const sprite = new PIXI.Sprite(getAvatarTexture(0))
        sprite.anchor.set(0.5, 0.5)
        sprite.width = 48
        sprite.height = 48
        sprite.roundPixels = true
        container.addChild(sprite)

        const nameTag = makeNameTag(userId.slice(0, 8))
        nameTag.position.set(0, 42)
        container.addChild(nameTag)

        entry = {
          x: 0,
          y: 0,
          tx: 0,
          ty: 0,
          lastNetAtMs: nowMs(),
          container,
          sprite,
          nameTag,
          avatarId: 0,
          displayName: null,
        }
        othersRef.current.set(userId, entry)
        return entry
      }

      const removeOther = (userId) => {
        const entry = othersRef.current.get(userId)
        if (!entry) return
        entry.container.destroy({ children: true })
        othersRef.current.delete(userId)
      }

      const drawOther = (_userId, entry, isNearby) => {
        entry.container.position.set(entry.x, entry.y)
        entry.sprite.alpha = isNearby ? 1 : 0.92
      }

      let lastTickAt = nowMs()
      drawMap()
      app.ticker.add(() => {
        const t = nowMs()
        const dt = Math.min(0.05, (t - lastTickAt) / 1000)
        lastTickAt = t

        const pressed = keyboardPressed.current
        const speed = 320
        let vx = 0
        let vy = 0
        if (pressed.has('left')) vx -= speed
        if (pressed.has('right')) vx += speed
        if (pressed.has('up')) vy -= speed
        if (pressed.has('down')) vy += speed

        if (vx !== 0 && vy !== 0) {
          const inv = 1 / Math.sqrt(2)
          vx *= inv
          vy *= inv
        }

        const w = worldRef.current
        const me = meRef.current
        const nx = clamp(me.x + vx * dt, 0, w.width)
        const ny = clamp(me.y + vy * dt, 0, w.height)

        if (nx !== me.x || ny !== me.y) {
          me.x = nx
          me.y = ny
          onMePosition?.({ x: me.x, y: me.y })

          const now = performance.now()
          if (now - lastSentMoveAtRef.current >= 50) {
            lastSentMoveAtRef.current = now
            socket.emit('move:update', { x: me.x, y: me.y })
          }
        }

        const viewW = app.renderer.width
        const viewH = app.renderer.height
        const camX = clamp(me.x - viewW / 2, 0, w.width - viewW)
        const camY = clamp(me.y - viewH / 2, 0, w.height - viewH)
        world.position.set(-camX, -camY)

        drawMe()
        drawRadius()

        const nearbySet = new Set(nearbyRef.current)
        for (const [userId, entry] of othersRef.current.entries()) {
          const age = (t - entry.lastNetAtMs) / 1000
          const blend = age < 0.25 ? 0.35 : 0.18
          entry.x = lerp(entry.x, entry.tx, blend)
          entry.y = lerp(entry.y, entry.ty, blend)
          drawOther(userId, entry, nearbySet.has(userId))
        }
      })

      const onSnapshot = ({ me, world: w, users }) => {
        meRef.current = {
          userId: me.userId,
          x: me.x,
          y: me.y,
          avatarId: me.avatarId ?? 0,
          displayName: me.displayName ?? null,
        }
        onMePosition?.({ x: meRef.current.x, y: meRef.current.y })
        meSprite.texture = getAvatarTexture(meRef.current.avatarId)
        setNameTagText(meNameTag, meRef.current.displayName || 'You')

        worldRef.current = w
        drawMap()

        for (const [id] of othersRef.current.entries()) removeOther(id)
        for (const u of users) {
          const entry = ensureOther(u.userId)
          entry.x = u.x
          entry.y = u.y
          entry.tx = u.x
          entry.ty = u.y
          entry.avatarId = u.avatarId ?? 0
          entry.displayName = u.displayName ?? null
          entry.sprite.texture = getAvatarTexture(entry.avatarId)
          setNameTagText(entry.nameTag, entry.displayName || u.userId.slice(0, 8))
          entry.lastNetAtMs = nowMs()
        }
      }

      const onJoined = ({ userId, x, y, avatarId, displayName }) => {
        const entry = ensureOther(userId)
        entry.x = x
        entry.y = y
        entry.tx = x
        entry.ty = y
        entry.avatarId = avatarId ?? 0
        entry.displayName = displayName ?? null
        entry.sprite.texture = getAvatarTexture(entry.avatarId)
        setNameTagText(entry.nameTag, entry.displayName || userId.slice(0, 8))
        entry.lastNetAtMs = nowMs()
      }

      const onLeft = ({ userId }) => {
        removeOther(userId)
        setNearby((prev) => {
          const next = prev.filter((id) => id !== userId)
          nearbyRef.current = next
          return next
        })
      }

      const onMoved = ({ userId, x, y }) => {
        const entry = ensureOther(userId)
        entry.tx = x
        entry.ty = y
        entry.lastNetAtMs = nowMs()
      }

      const onNear = ({ peerId }) => {
        setNearby((prev) => {
          if (prev.includes(peerId)) return prev
          const next = [...prev, peerId]
          nearbyRef.current = next
          return next
        })
      }
      const onFar = ({ peerId }) => {
        setNearby((prev) => {
          const next = prev.filter((id) => id !== peerId)
          nearbyRef.current = next
          return next
        })
      }

      socket.on('state:snapshot', onSnapshot)
      socket.on('user:joined', onJoined)
      socket.on('user:left', onLeft)
      socket.on('user:moved', onMoved)
      socket.on('proximity:connected', onNear)
      socket.on('proximity:disconnected', onFar)

      appRef.current.__vc_handlers = { onSnapshot, onJoined, onLeft, onMoved, onNear, onFar }
    })()

    return () => {
      destroyed = true

      const handlers = appRef.current?.__vc_handlers
      if (handlers) {
        socket.off('state:snapshot', handlers.onSnapshot)
        socket.off('user:joined', handlers.onJoined)
        socket.off('user:left', handlers.onLeft)
        socket.off('user:moved', handlers.onMoved)
        socket.off('proximity:connected', handlers.onNear)
        socket.off('proximity:disconnected', handlers.onFar)
      }

      for (const [, entry] of othersRef.current.entries()) {
        try {
          entry.container?.destroy?.({ children: true })
        } catch {
          // ignore
        }
      }
      othersRef.current.clear()
      nearbyRef.current = []
      setNearby([])

      try {
        appRef.current?.destroy()
      } catch {
        // ignore
      }
      appRef.current = null
    }
  }, [socket, keyboardPressed, onMePosition])

  return (
    <div className="relative h-full w-full">
      <div ref={hostRef} className="absolute inset-0" />
      {initError ? (
        <div className="pointer-events-none absolute inset-x-4 top-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100 backdrop-blur">
          Pixi failed to initialize: {initError}
        </div>
      ) : null}
      <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-black/40 px-3 py-2 text-sm text-gray-200 backdrop-blur">
        <div className="font-medium">Virtual Cosmos</div>
        <div className="text-gray-300">Nearby: {nearby.length}</div>
      </div>
    </div>
  )
}

