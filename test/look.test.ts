// Where a buddy looks: at the pointer, or around (src/look.ts).

import { expect, test } from 'bun:test'
import { LOOK_AROUND_MS, createLook, gazeToward } from '../src/look.ts'
import { isGaze } from '../src/standard.ts'

const setup = () => {
  let t = 0, i = 0
  const seq = [0.9, 0.5, 0.7, 0.3, 0.6]
  return { look: createLook({ now: () => t, random: () => seq[i++ % seq.length]! }), go: (ms: number) => { t += ms } }
}

test('a point on the canvas becomes a gaze: right is +x, up is +y, never past 1', () => {
  const head = { x: 100, y: 100 }
  expect(gazeToward(100, 100, head, 50)).toEqual({ x: 0, y: 0 })
  expect(gazeToward(125, 100, head, 50)).toEqual({ x: 0.5, y: 0 })
  expect(gazeToward(100, 75, head, 50)).toEqual({ x: 0, y: 0.5 })
  expect(gazeToward(900, 100, head, 50)).toEqual({ x: 1, y: 0 })
  const far = gazeToward(-900, 1100, head, 0)
  expect(Math.hypot(far.x, far.y)).toBeCloseTo(1, 1)
})

test('it looks at the pointer, except while it thinks', () => {
  const { look } = setup()
  look.at({ x: 0.3, y: 0.2 })
  for (const p of ['idle', 'listening', 'speaking'] as const) expect(look.gaze(p)).toEqual({ x: 0.3, y: 0.2 })
  expect(look.gaze('thinking')).toBeNull()
})

test('once the pointer has gone it looks around, then rests', () => {
  const { look, go } = setup()
  look.at({ x: 0.3, y: 0.2 })
  look.at(null)
  const seen = new Set<string>()
  for (let t = 0; t < LOOK_AROUND_MS; t += 100) { const g = look.gaze('idle'); if (g) { expect(isGaze(g)).toBe(true); seen.add(JSON.stringify(g)) } go(100) }
  expect(seen.size).toBeGreaterThan(2)
  expect([...seen].some((s) => JSON.parse(s).x > 0) && [...seen].some((s) => JSON.parse(s).x < 0)).toBe(true)
  go(100)
  expect(look.gaze('idle')).toBeNull()
})

test('it does not look around during a conversation', () => {
  const { look, go } = setup()
  for (let t = 0; t < 10_000; t += 100) { expect(look.gaze('listening')).toBeNull(); go(100) }
})
