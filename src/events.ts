// What the SDK needs to know about a voice conversation, as small interfaces of its own. Any voice
// stack that emits these events can drive a buddy (talk.ts); nothing here depends on one.

/** How loud a clip is: one value (0..1) per `windowMs`. */
export interface SpeechEnvelope { windowMs: number; envelope: readonly number[] }

/** The steps of a conversation, in the order they usually happen. */
export type TurnStep = 'ready' | 'listening' | 'hearing' | 'understanding' | 'thinking' | 'speaking' | 'interrupted' | 'paused' | 'ended'

/** Something happened in the conversation. A source may send more fields; a buddy ignores them. */
export interface TurnNews {
  step: TurnStep
  /** Why it ended. `failed`, `timeout`, `not-heard` and `mic-blocked` show briefly as an error. */
  reason?: string
  /** With `speaking`: the loudness of the clip that is playing. */
  envelope?: SpeechEnvelope
  /** Seconds into that clip, read from the player (negative = not sounding). */
  clock?: () => number
}

/** How loud the person is: `level` 0..1, and whether it is above the room's own noise. */
export interface Level { level: number; heard: boolean }
