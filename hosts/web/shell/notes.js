// Carries the notes of `dots.bridge` between the game and the browser: requests to the server and the kept
// settings. `server.json` beside this file says which server; scripts/server-env.sh writes it.
const PATIENCE = 12000
const encoder = new TextEncoder()
const decoder = new TextDecoder()

/** `named(language, title)` hears in which language the game speaks now and what it is called there. */
export async function openNotes({ exports: e, handle }, named) {
  const server = await fetch('server.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
  // Two players in two tabs of one browser: `?player=2` gives a tab its own account.
  const player = new URLSearchParams(location.search).get('player') ?? ''
  const key = `dots.${server.env ?? 'none'}${player && `.${player}`}`
  let room = 4096
  let place = e.blood_alloc(room, 16) >>> 0

  const give = text => {
    const bytes = encoder.encode(text)
    const at = e.blood_alloc(Math.max(bytes.length, 1), 16) >>> 0
    if (!at) throw Error('out of memory')
    new Uint8Array(e.memory.buffer, at, bytes.length).set(bytes)
    e.give_note(handle, at, bytes.length)
    e.blood_free(at, Math.max(bytes.length, 1))
  }
  const take = () => {
    const size = e.take_note(handle, place, room) >>> 0
    if (size <= room) return size ? decoder.decode(new Uint8Array(e.memory.buffer, place, size)) : ''
    e.blood_free(place, room)
    room = size * 2
    place = e.blood_alloc(room, 16) >>> 0
    return take()
  }

  const ask = async (id, path, token, body) => {
    let status = 0, text = ''
    try {
      if (!server.url) throw Error('server.json names no server')
      const headers = { 'content-type': 'application/json', apikey: server.key }
      if (token) headers.authorization = `Bearer ${token}`
      const answer = await fetch(server.url + path, { method: 'POST', headers, body, signal: AbortSignal.timeout(PATIENCE) })
      text = await answer.text()
      status = answer.status
    } catch (error) {
      console.warn('no answer from the server:', error.message)
      text = ''
    }
    arrived.push(`answer\n${id}\n${status}\n${text}`)
  }
  const copy = text => navigator.clipboard.writeText(text).then(() => arrived.push('copied\n1'), () => arrived.push('copied\n0'))
  // A link to a room ends with `#CODE`. It is used once: after a reload the player decides anew.
  const enter = () => {
    if (location.hash.length < 2) return
    arrived.push(`room\n${location.hash.slice(1)}`)
    history.replaceState(null, '', location.pathname + location.search)
  }
  // Answers wait for the next frame, so that the game is never entered twice at once.
  const arrived = []

  return {
    start() {
      give(`language\n${navigator.language}`)
      give(`place\n${location.origin}${location.pathname}`)
      give('opens')
      let kept = null
      try { kept = localStorage.getItem(key) } catch { /* a private window may refuse */ }
      if (kept) give(`kept\n${kept}`)
      enter()
      addEventListener('hashchange', enter)
    },
    carry() {
      while (arrived.length) give(arrived.shift())
      for (let note = take(); note; note = take()) {
        const [kind, ...rest] = note.split('\n')
        if (kind === 'ask') ask(rest[0], rest[1], rest[2], rest.slice(3).join('\n'))
        if (kind === 'title') named(rest[0], rest[1])
        if (kind === 'open') window.open(rest[0], '_blank', 'noopener')
        if (kind === 'copy') copy(rest.join('\n'))
        if (kind === 'keep') {
          try { localStorage.setItem(key, rest.join('\n')) } catch { /* the choice holds until the page closes */ }
        }
      }
    },
  }
}
