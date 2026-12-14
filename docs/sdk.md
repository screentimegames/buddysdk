# The SDK

The reference implementation of the [buddy standard](../SPEC.md): what each file does, and how to use
the mouth and the feelings. Paths are from `src/`, except where they say otherwise.

## What's inside

| File | What it is |
| --- | --- |
| `standard.ts` | The shared names: a skeleton named after VRM 1.0's humanoid bones, feelings (with a fallback to the VRM presets every model has), visemes, moves, postures and talk phases. |
| `schema.ts` | A buddy's state as small JSON (`BuddyUpdate`: send only what changed), a parser that drops bad fields, and a buddy manifest. |
| `mouth.ts` | The talking mouth: loudness to opening, with a floor that keeps it shut between words. |
| `state.ts` | The state machine: phases, feelings that fade in, hold and fade out, moves, and the mouth. |
| `emotes.ts` | The emotes as motion: `emotePose(name, ms)` is a pure function of time that any renderer can use. Emotes that want an animation clip play the fallback the standard names. |
| `look.ts` | `createLook`: look at the pointer, and around for a while once it has gone. It steps aside while the buddy thinks. |
| `talk.ts` | `followTalk`: drive the state machine from a voice conversation's events (`events.ts`). |
| `color.ts` | `turnHue`: turn a colour round the colour wheel at the same lightness (OKLCH), leaving greys alone, so one model can be drawn in many colours and stay readable. |
| `quadruped.ts`, `quadruped-walk.ts` | Four-legged buddies: the [quadruped profile](quadruped.md) puts four legs on the same 19 bones (front legs on the arm bones). `checkQuadruped` says whether a file meets it, `quadrupedWalk(t)` is a four-beat walk as a pure function of time, and `examples/boxpup/make.ts` builds the test creature. |
| `three.ts` (`buddysdk/three`) | `createVrmBuddy`: draw any VRM 1.0 model on a canvas from those updates (a model made in a T-pose stands with its arms at its sides; `restPose: false` keeps its own pose), with breathing, blinks, eye movements, a pose per phase and the emotes, plus `poke()` (a tap: a small hop, no face change), `turn(rad)` (a sideways drag) and `setName(text)`, which prints the buddy's name on a model's `NameTag` mesh like a shirt (or pass `name` up front), and `joints()`: where each bone is on the canvas, for labels or a debug view. `hueShift` (degrees) draws the model in another colour: every coloured material, vertex colour and the name's gradient turned by `color.ts`, greys kept. For a page that poses the model itself, `bone(name)` is a bone of the normalized humanoid rig (the renderer animates only spine, chest, neck and head, and an emote also moves the whole figure; `onPose`, called each frame after it poses them, is where a page turns those on top) and `camera` is the camera it draws with (a page may move it, with three's `OrbitControls` say, aimed at `target`). `onProgress(loaded, total)` reports the model download in bytes, for a loading bar. It frames head and shoulders; `frame: 'full'` (or `reframe('full')` later) shows the whole figure. It fills whatever box its canvas has. Needs `three` and `@pixiv/three-vrm`, which are optional peers; the root entry never loads them. |

## The mouth follows the player

Each `speaking` event carries the clip's loudness envelope
and, when the player can tell, a clock: seconds into that clip, read from the
player itself. The mouth reads the envelope at that clock, so it never runs
ahead of a voice that started late. Without a clock it counts from when the
envelope arrived. A voice with no loudness at all (a browser's own voice) gets
a gentle wobble, and only until the turn's first envelope arrives. If your voice always
sends an envelope, turn that off with `createBuddyState({ fakeMouth: false })`, so the mouth stays
shut before the first clip.

When the voice is cut off, because the person interrupted say, call `brain.stop()`: the mouth shuts
at once instead of easing. `followTalk` does this for you.

## Using feelings

Feelings are off unless you turn them on. By default a buddy listens, thinks
and talks with its mouth in sync, and that's all. A feeling guessed from a
reply's words reads as fake, so don't guess one unless something real says
how the words feel, such as a speech model that reports it.

If a reply carries `feeling` (one of `FEELING_NAMES`) and `intensity` (0 to 1),
`followTalk` shows it for a few seconds and then fades back to the phase's own
look. A reply without them shows nothing. Pass `feelingOf` to work it out some
other way. Keep intensities low: a big face on a small buddy reads as wrong.
