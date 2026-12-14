// Stream frames from an offline Chromium instance. No third-party JS or HTML
// is served on the dashboard origin and no application port is published.
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createInterface } from 'node:readline'
import { session } from './render.mjs'
import { check } from './corpus.mjs'
import { readRun } from './spec.mjs'
import { json, cmd, one } from '../db.mjs'

const sessions = new Map()
export async function preview({ id, token, side, action }) {
  if (token) {
    const live = sessions.get(token)
    check(live, 'Preview timed out. Start it again.')
    if (action === 'close') {
      live.close()
      return {}
    }
    check(
      action &&
        ((Number.isFinite(action.x) &&
          Number.isFinite(action.y) &&
          action.x >= 0 &&
          action.x <= 1280 &&
          action.y >= 0 &&
          action.y <= 800) ||
          [
            'Enter',
            'Escape',
            'Tab',
            'Backspace',
            'Delete',
            'ArrowLeft',
            'ArrowRight',
            'ArrowUp',
            'ArrowDown',
          ].includes(action.key) ||
          (typeof action.text === 'string' && action.text.length <= 100) ||
          (Number.isFinite(action.scroll) && Math.abs(action.scroll) <= 1000)),
      'Invalid input',
    )
    const input =
      Number.isFinite(action.x) && Number.isFinite(action.y)
        ? { x: action.x, y: action.y }
        : typeof action.text === 'string' && action.text.length <= 100
          ? { text: action.text }
          : Number.isFinite(action.scroll)
            ? { scroll: action.scroll }
            : { key: action.key }
    return live.send(input)
  }
  check(sessions.size < 4, 'Close a preview before opening another')
  const row = readRun(id)
  check(
    row.stage === 'done' &&
      !one('select 1 from excluded where repo=?', row.spec.source.repo),
    'Unavailable alternative',
  )
  const patches =
    side === 'before'
      ? row.parent
        ? readRun(row.parent).generation.patches
        : []
      : row.generation.patches
  token = randomUUID()
  const container = 'atlas-preview-' + token
  let child,
    timer,
    waiting,
    closed = false
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    sessions.delete(token)
    child?.stdin.end()
    child?.kill()
    if (child) cmd('docker', ['rm', '-f', container]).catch(() => {})
    waiting?.reject(Error('Preview ended'))
  }
  function send(action) {
    check(!waiting, 'Wait for the last frame')
    clearTimeout(timer)
    timer = setTimeout(close, action ? 120000 : 360000)
    return new Promise((resolve, reject) => {
      waiting = { resolve, reject }
      if (action) child.stdin.write(json(action) + '\n')
    })
  }
  sessions.set(token, { close, send })
  const first = send()
  session(
    row.spec.source,
    row.spec.region,
    async ({ bundle, offline, image }) => {
      check(!closed, 'Preview closed')
      const input = await bundle(patches)
      check(!closed, 'Preview closed')
      child = spawn('docker', [
        ...offline,
        '-e',
        'ATLAS_INTERACTIVE=' + input.length,
        image,
      ])
      let error = ''
      child.stderr.on('data', (data) => (error = (error + data).slice(-500)))
      child.stdin.on('error', () => {})
      child.stdin.write(input)
      const lines = createInterface({ input: child.stdout })
      child.on('error', (e) => {
        waiting?.reject(e)
        close()
      })
      for await (const line of lines) {
        check(line.length < 5000000, 'Oversized preview')
        const frame = JSON.parse(line)
        check(
          typeof frame.image === 'string' &&
            /^[A-Za-z0-9+/=]+$/.test(frame.image),
          'Failed to render preview',
        )
        waiting?.resolve({ token, image: frame.image, dialog: frame.dialog })
        waiting = null
        clearTimeout(timer)
        timer = setTimeout(close, 120000)
      }
      throw Error(error || 'Preview ended')
    },
    () => {},
    container,
  ).catch((e) => {
    waiting?.reject(e)
    close()
  })
  return first
}
