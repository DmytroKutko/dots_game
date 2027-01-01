// The browser side of the game: canvases, input and the frame loop. No rules and no drawing decisions.
import { openWindow } from './window.js'
import { renderer } from './render.js'
import { EV, ROLE } from './abi.js'
import { bindEditor } from './editor.js'
import { openNotes } from './notes.js'

// Our own events, see web.blood.
const HOST_START = 1000
const HOST_THEME = 1001
const HOST_TOUCH = 1002
const HOST_PINCH = 1003

const SHIFT = 2
// Keys without a character of their own, by the numbers `ui` uses.
const KEYS = { Tab: 9, Enter: 13, Escape: 27, ArrowUp: 63232, ArrowDown: 63233, ArrowLeft: 63234, ArrowRight: 63235 }

const game = document.getElementById('game')
const canvas = id => document.getElementById(id)

// What the page says itself, before or after the game. Everything else comes from `dots.l10n`.
const WORDS = {
  uk: ['Крапки', 'Гра зупинилася через помилку. Онови сторінку, щоб грати далі.'],
  en: ['Dots', 'The game stopped because of an error. Reload the page to play on.'],
  pl: ['Kropki', 'Gra zatrzymała się z powodu błędu. Odśwież stronę, aby grać dalej.'],
  de: ['Punkte', 'Das Spiel wurde durch einen Fehler angehalten. Lade die Seite neu, um weiterzuspielen.'],
  es: ['Puntos', 'El juego se detuvo por un error. Recarga la página para seguir jugando.'],
  fr: ['Points', 'Le jeu s’est arrêté à cause d’une erreur. Recharge la page pour continuer.'],
  it: ['Punti', 'Il gioco si è fermato per un errore. Ricarica la pagina per continuare.'],
}
let language
function speak(tag, title) {
  language = tag
  document.documentElement.lang = tag
  document.title = title
  game.setAttribute('aria-label', title)
}
// Until the game says which language the player has chosen, the page speaks that of the browser.
const first = navigator.language.slice(0, 2) in WORDS ? navigator.language.slice(0, 2) : 'en'
speak(first, WORDS[first][0])

function showProblem(error) {
  console.error(error)
  const box = document.getElementById('problem')
  box.textContent = WORDS[language][1]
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
  const notes = await openNotes(page, speak)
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

  // `ui.web` leaves the text of a field to the page, so every field on the screen has a real input. It shows
  // the text, the hint and the caret, and brings the keyboard of a phone, the clipboard and input methods.
  // The game still draws the frame and takes the clicks.
  const fields = new Map()
  let typing = null
  const commit = (id, op, anchor, caret, text, basis) => page.edit(performance.now(), id, op, anchor, caret, text, basis)
  const addField = field => {
    const input = document.createElement('input')
    input.setAttribute('aria-label', field.name)
    input.placeholder = field.name
    input.tabIndex = -1
    game.append(input)
    const made = { input, sync: bindEditor(input, field.id, commit) }
    fields.set(field.id, made)
    return made
  }
  const follow = picture => {
    if (!picture) return
    const seen = new Set()
    typing = null
    for (const field of picture.controls) {
      if (field.role !== ROLE.textField) continue
      seen.add(field.id)
      const made = fields.get(field.id) ?? addField(field)
      const [x, y, w, h] = field.rect
      Object.assign(made.input.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
      made.sync(field, picture)
      if (field.id === picture.focus) typing = made
    }
    for (const [id, made] of fields) {
      if (seen.has(id)) continue
      made.input.remove()
      fields.delete(id)
    }
    if (fields.size) game.style.setProperty('--field', page.exports.is_dark(page.handle) ? '#FFFFFF' : '#1D2C63')
    const active = document.activeElement
    if (typing) {
      if (active !== typing.input) typing.input.focus({ preventScroll: true })
    } else if (active !== game && (active === document.body || game.contains(active))) {
      game.focus({ preventScroll: true })
    }
  }

  // Positions travel in sixteenths of a point. Moves wait for the frame, because only the last one matters.
  const at = e => [Math.round(e.clientX * 16), Math.round(e.clientY * 16)]
  let moved = null
  const flushMove = () => {
    if (moved) send(EV.move, 0, ...moved)
    moved = null
  }
  const fingers = new Map()
  const bits = new DataView(new ArrayBuffer(4))
  let span = 0
  // Two fingers move and zoom the sheet. Until all are lifted, none of them places a dot.
  const pinch = () => {
    const [a, b] = fingers.values()
    const next = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
    bits.setFloat32(0, span ? next / span : 0)
    send(HOST_PINCH, bits.getUint32(0), Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2))
    span = next
  }
  let pinched = false
  game.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    e.preventDefault()
    if (!typing) game.focus({ preventScroll: true })
    game.setPointerCapture(e.pointerId)
    moved = null
    const touch = e.pointerType === 'touch'
    if (touch) {
      fingers.set(e.pointerId, at(e))
      if (fingers.size > 1) {
        pinched = true
        span = 0
        send(EV.blur)
        if (fingers.size === 2) pinch()
        return
      }
      pinched = false
    } else if (!e.isPrimary) {
      return
    }
    send(HOST_TOUCH, 0, touch ? 1 : 0)
    send(EV.move, 0, ...at(e))
    send(EV.down, 0, ...at(e))
  })
  game.addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) {
      fingers.set(e.pointerId, at(e))
      if (fingers.size === 2 && pinched) return pinch()
    }
    if (e.isPrimary && !pinched) moved = at(e)
  })
  const lift = e => {
    fingers.delete(e.pointerId)
    span = 0
    const wasPinch = pinched
    if (!fingers.size) pinched = false
    return wasPinch
  }
  game.addEventListener('pointerup', e => {
    if (e.button !== 0) return
    if (lift(e) || !e.isPrimary) return
    flushMove()
    // A phone opens its keyboard only for a focus given during the touch itself.
    follow(send(EV.up, 0, ...at(e)))
  })
  game.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') moved = [-16, -16] })
  game.addEventListener('pointercancel', e => { lift(e); moved = null; send(EV.blur) })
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
    if (typing && !['Tab', 'Enter', 'Escape'].includes(e.key)) return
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
  notes.start()
  game.dataset.renderer = kind

  // The ink is never quite still, so every frame is drawn. A hidden tab gets no frames.
  const frame = () => {
    if (stopped) return
    fit()
    flushMove()
    const picture = send()
    if (!picture) return
    try {
      notes.carry()
      follow(picture)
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
