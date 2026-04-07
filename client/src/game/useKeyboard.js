import { useEffect, useRef } from 'react'

const KEYMAP = new Map([
  ['KeyW', 'up'],
  ['ArrowUp', 'up'],
  ['KeyS', 'down'],
  ['ArrowDown', 'down'],
  ['KeyA', 'left'],
  ['ArrowLeft', 'left'],
  ['KeyD', 'right'],
  ['ArrowRight', 'right'],
])

export function useKeyboard() {
  const pressedRef = useRef(new Set())

  useEffect(() => {
    const shouldCapture = () => {
      const el = document.activeElement
      if (!el) return true
      if (el === document.body) return true
      const tag = el.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false
      if (el.isContentEditable) return false
      return true
    }

    const onDown = (e) => {
      const dir = KEYMAP.get(e.code)
      if (!dir) return
      if (!shouldCapture()) return
      e.preventDefault()
      pressedRef.current.add(dir)
    }
    const onUp = (e) => {
      const dir = KEYMAP.get(e.code)
      if (!dir) return
      if (!shouldCapture()) return
      e.preventDefault()
      pressedRef.current.delete(dir)
    }
    const onBlur = () => pressedRef.current.clear()

    window.addEventListener('keydown', onDown, { capture: true })
    window.addEventListener('keyup', onUp, { capture: true })
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown, { capture: true })
      window.removeEventListener('keyup', onUp, { capture: true })
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  return pressedRef
}

