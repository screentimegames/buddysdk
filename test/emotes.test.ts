// The emotes as motion (src/emotes.ts).

import { expect, test } from 'bun:test'
import { emoteMs, emotePose, type EmotePose } from '../src/emotes.ts'
import { EMOTES, EMOTE_NAMES } from '../src/standard.ts'

const FULL_TURN = 2 * Math.PI
/** How far a pose is from rest. A whole turn looks the same as none. */
const away = (p: EmotePose) => {
  const turn = Math.abs(p.turn) % FULL_TURN
  return Math.max(Math.min(turn, FULL_TURN - turn), Math.abs(p.stretch - 1), ...[p.roll, p.spinePitch, p.spineRoll, p.headPitch, p.headRoll].map(Math.abs))
}

test('every emote moves the figure, takes about a second, and starts and ends at rest', () => {
  for (const name of EMOTE_NAMES) {
    const ms = emoteMs(name)
    expect(ms).toBeGreaterThanOrEqual(600)
    expect(ms).toBeLessThanOrEqual(1600)
    for (const t of [-1, 0, 1, ms - 1, ms, ms + 1000]) expect(away(emotePose(name, t))).toBeLessThan(0.01)
    const most = Math.max(...Array.from({ length: 50 }, (_, i) => away(emotePose(name, (ms * i) / 50))))
    expect(most).toBeGreaterThan(0.04)
  }
})

test('no emote jumps from one frame to the next', () => {
  for (const name of EMOTE_NAMES) {
    for (let t = 0; t < emoteMs(name); t += 16) {
      const a = emotePose(name, t), b = emotePose(name, t + 16)
      for (const k of Object.keys(a) as (keyof EmotePose)[]) {
        const step = Math.abs(a[k] - b[k])
        expect(k === 'turn' && step > Math.PI ? FULL_TURN - step : step).toBeLessThan(0.2)
      }
    }
  }
})

test('an emote that wants a clip plays the fallback the standard names', () => {
  for (const e of EMOTES) if (e.kind === 'clip') expect(emotePose(e.name, 200)).toEqual(emotePose(e.fallback, 200))
})
