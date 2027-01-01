// The browser side of the game: canvases, input and the frame loop. No rules and no drawing decisions.
import { openWindow } from './window.js'
import { renderer } from './render.js'
import { EV } from './abi.js'

// Our own events, see web.blood.
const HOST_START = 1000
const HOST_THEME = 1001

const SHIFT = 2
// Keys without a character of their own, by the numbers `ui` uses.
const KEYS = { Tab: 9, Enter: 13, Escape: 27, ArrowUp: 63232, ArrowDown: 63233, ArrowLeft: 63234, ArrowRight: 63235 }

const game = document.getElementById('game')
const canvas = id => document.getElementById(id)

function showProblem(error) {
  console.error(error)
  const box = document.getElementById('problem')
  box.textContent = 'Гра зупинилася через помилку. Оновіть сторінку, щоб почати нову партію.'
  box.hidden = false
  game.hidden = true
}

async function start() {
  // Text is drawn on a canvas, which does not wait for fonts by itself.
  const fonts = Promise.all([400, 600, 800].map(weight => document.fonts.load(`${weight} 16px Geologica`, 'Крапки 0')))
  const wasm = fetch('game.wasm').then(answer => {
    if (!answer.ok) throw Error(`game.wasm: HTTP ${answer.status}`)
    return answer.arrayBuffer()
  })
  const [kind, draw] = await renderer(canvas('shapes'), showProblem, canvas('shapes-over'))
  await fonts
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const page = await openWindow(await wasm, game.clientWidth, game.clientHeight, calm)
  const inks = { baseInk: canvas('texts').getContext('2d'), overlayInk: canvas('texts-over').getContext('2d') }

  let width = 0, height = 0, scale = 0, stopped = false
  const send = (type = 0, mods = 0, a = 0, b = 0) => {
    if (stopped) return null
    try {
      return page.step(performance.now(), type, mods, a, b)
    } catch (error) {
      stopped = true
      showProblem(error)
      return null
    }
  }

  const fit = () => {
    const sizes = [game.clientWidth, game.clientHeight, Math.min(devicePixelRatio || 1, 3)]
    if (!sizes[0] || !sizes[1] || (sizes[0] === width && sizes[1] === height && sizes[2] === scale)) return
    ;[width, height, scale] = sizes
    for (const c of game.querySelectorAll('canvas')) {
      c.width = Math.round(width * scale)
      c.height = Math.round(height * scale)
    }
    send(EV.resize, 0, Math.round(width * 16), Math.round(height * 16))
  }

  // Positions travel in sixteenths of a point. Moves wait for the frame, because only the last one matters.
  const at = e => [Math.round(e.clientX * 16), Math.round(e.clientY * 16)]
  let moved = null
  const flushMove = () => {
    if (moved) send(EV.move, 0, ...moved)
    moved = null
  }
  game.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    game.focus({ preventScroll: true })
    game.setPointerCapture(e.pointerId)
    moved = null
    send(EV.move, 0, ...at(e))
    send(EV.down, 0, ...at(e))
  })
  game.addEventListener('pointermove', e => { if (e.isPrimary) moved = at(e) })
  game.addEventListener('pointerup', e => {
    if (e.button !== 0 || !e.isPrimary) return
    flushMove()
    send(EV.up, 0, ...at(e))
  })
  game.addEventListener('pointerleave', () => { moved = [-16, -16] })
  game.addEventListener('pointercancel', () => { moved = null; send(EV.blur) })
  window.addEventListener('blur', () => send(EV.blur))
  game.addEventListener('wheel', e => {
    // With Ctrl it is the browser's own zoom, or a pinch on a touchpad, which should zoom the sheet.
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? height : 1
    const pinch = e.ctrlKey ? 4 : 1
    moved = null
    send(EV.move, 0, ...at(e))
    send(EV.scroll, 0, 0, Math.round(-e.deltaY * unit * pinch * 16))
  }, { passive: false })
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const code = KEYS[e.key] ?? ([...e.key].length === 1 ? e.key.codePointAt(0) : 0)
    if (!code) return
    e.preventDefault()
    if (e.repeat && !e.key.startsWith('Arrow')) return
    send(EV.key, e.shiftKey ? SHIFT : 0, code)
  })

  const dark = matchMedia('(prefers-color-scheme: dark)')
  const theme = () => send(HOST_THEME, 0, dark.matches ? 1 : 0)
  dark.addEventListener('change', theme)

  send(HOST_START, 0, crypto.getRandomValues(new Uint32Array(1))[0] >>> 2)
  theme()
  game.dataset.renderer = kind

  // The ink is never quite still, so every frame is drawn. A hidden tab gets no frames.
  const frame = () => {
    if (stopped) return
    fit()
    flushMove()
    const picture = send()
    if (!picture) return
    try {
      draw(picture, width, height, scale, inks)
    } catch (error) {
      stopped = true
      showProblem(error)
      return
    }
    requestAnimationFrame(frame)
  }
  frame()
}

start().catch(showProblem)
