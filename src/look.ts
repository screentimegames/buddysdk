// Where a buddy looks while nothing else decides it: at the pointer while there is one, and around the room
// for a while when there is not. Feed it the pointer, and pass what it says to the state machine each frame:
//
//   const look = createLook()
//   canvas.onpointermove = (e) => look.at(gazeToward(e.offsetX, e.offsetY, head, canvas.clientHeight / 2))
//   canvas.onpointerleave = () => look.at(null)
//   brain.gaze(look.gaze(brain.state.phase))      // before brain.tick()
//
// `head` is where the buddy's head is on the canvas (the renderer's `joints()` says). No DOM here.

import type { Gaze, Phase } from './standard.ts';

export interface GazePoint { x: number; y: number }

/** How long a buddy looks around after the pointer has gone. Then it rests, so its renderer can stop drawing. */
export const LOOK_AROUND_MS = 20_000;

const r2 = (n: number) => Math.round(n * 100) / 100;

/** A point on the canvas (pixels, y down) as a gaze: `reach` pixels from the head is as far as the eyes go. */
export function gazeToward(x: number, y: number, head: GazePoint, reach: number): GazePoint {
  const dx = (x - head.x) / Math.max(1, reach), dy = (head.y - y) / Math.max(1, reach);
  const far = Math.max(1, Math.hypot(dx, dy));
  return { x: r2(dx / far), y: r2(dy / far) };
}

export function createLook(o: { now?: () => number; random?: () => number } = {}) {
  const now = o.now ?? (() => performance.now()), random = o.random ?? Math.random;
  let point: GazePoint | null = null, goneAt = now(), nextAt = goneAt + 1000;
  let glance: GazePoint | null = null;
  return {
    /** Where the pointer is (see `gazeToward`), or null once it has gone. */
    at(p: GazePoint | null) {
      if (!p && point) { goneAt = now(); nextAt = goneAt + 600; glance = null; }
      point = p;
    },
    /** Where to look now. null = leave it to the phase, as it is while the buddy thinks. */
    gaze(phase: Phase): Gaze | null {
      if (phase === 'thinking' || phase === 'understanding') return null;
      if (point) return point;
      const t = now();
      // In a conversation it looks at the person, not around the room.
      if (phase !== 'idle' || t - goneAt > LOOK_AROUND_MS) return null;
      if (t >= nextAt) {
        nextAt = t + 1200 + random() * 2000;
        // Mostly to one side and then the other, with a look back at the person now and then.
        const side = glance && glance.x > 0 ? -1 : 1;
        glance = random() < 0.25 ? null : { x: r2(side * (0.4 + random() * 0.5)), y: r2(random() * 0.8 - 0.3) };
      }
      return glance;
    },
  };
}
