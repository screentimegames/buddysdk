// The emotes as motion: where an emote puts the whole figure at one moment, as a pure function of time.
//
// Only the six procedural emotes are drawn here. The three that want an animation clip (hop, cheer, peek)
// play the fallback the standard names for them. Every pose starts and ends at rest, so a renderer can add
// it on top of whatever the buddy is already doing. No three.js: any renderer can use it.

import { EMOTES, type EmoteName } from './standard.ts';

/**
 * What an emote adds to the resting figure. Angles are in radians, as seen by someone facing the buddy:
 * `roll` and `spineRoll` lean toward the viewer's left, `headPitch` tips the face down, `turn` spins on the spot.
 */
export interface EmotePose {
  /** The whole figure, about its feet. */
  turn: number; roll: number;
  /** Height as a share of the figure's own (1 = as it is). The feet stay on the ground. */
  stretch: number;
  /** The upper body, then the head, each on top of the one below. */
  spinePitch: number; spineRoll: number; headPitch: number; headRoll: number;
}

type Drawn = Extract<(typeof EMOTES)[number], { kind: 'procedural' }>['name'];

const REST: Readonly<EmotePose> = { turn: 0, roll: 0, stretch: 1, spinePitch: 0, spineRoll: 0, headPitch: 0, headRoll: 0 };
const smooth = (p: number) => p * p * p * (p * (p * 6 - 15) + 10);
/** Up from 0, held at 1, back to 0: `edge` is the share of the time spent on each way. */
const held = (p: number, edge: number) => smooth(Math.min(1, p / edge, (1 - p) / edge));
const wave = (p: number, times: number) => Math.sin(p * times * 2 * Math.PI);

const DRAW: Record<Drawn, { ms: number; at: (p: number) => Partial<EmotePose> }> = {
  wiggle: { ms: 800, at: (p) => { const w = wave(p, 3) * held(p, 0.3); return { turn: w * 0.16, roll: w * 0.025, spineRoll: w * 0.09, headRoll: w * -0.08 }; } },
  tilt: { ms: 1200, at: (p) => { const w = held(p, 0.3); return { roll: w * 0.02, spineRoll: w * 0.07, headRoll: w * 0.26 }; } },
  nod: { ms: 800, at: (p) => { const w = Math.sin(p * Math.PI) ** 2; return { spinePitch: w * 0.07, headPitch: w * 0.32 }; } },
  bounce: { ms: 900, at: (p) => { const w = wave(p, 2) * held(p, 0.25) * (1 - p * 0.5); return { stretch: 1 - w * 0.07, headPitch: w * 0.1 }; } },
  sway: { ms: 1600, at: (p) => { const w = wave(p, 1) * held(p, 0.3); return { roll: w * 0.035, spineRoll: w * 0.1, headRoll: w * 0.1 }; } },
  twirl: { ms: 1100, at: (p) => ({ turn: smooth(p) * 2 * Math.PI, stretch: 1 + Math.sin(p * Math.PI) ** 2 * 0.02 }) },
};

/** The emote that is drawn for this one: itself, or the fallback of one that wants a clip. */
function drawn(name: EmoteName): Drawn {
  const e = EMOTES.find((m) => m.name === name)!;
  return (e.kind === 'clip' ? e.fallback : e.name) as Drawn;
}

/** How long an emote plays, in milliseconds. */
export function emoteMs(name: EmoteName): number { return DRAW[drawn(name)].ms; }

/** Where an emote puts the figure `ms` after it started. Before it starts and once it is over: at rest. */
export function emotePose(name: EmoteName, ms: number): EmotePose {
  const d = DRAW[drawn(name)];
  return ms > 0 && ms < d.ms ? { ...REST, ...d.at(ms / d.ms) } : { ...REST };
}
