# Buddy SDK

**A draft open standard for buddies, with code that shows it working.**

A buddy is a character that sits next to a conversation and shows what is going on: it listens,
thinks, talks with its mouth in step with the voice, and sometimes has a feeling.

**It's the glue between a voice and a 3D character.** Great open tools already cover the two ends. This
joins them, so you don't have to work it out again in every app.

<img src="docs/media/skeleton.webp" alt="The skeleton buddy from the demo: a round face on a figure made of the standard's 19 bones" width="420">

## What it adds

We build on other people's good work, and add the layer that makes a character part of a conversation:

| | What it gives you |
| --- | --- |
| [three.js](https://threejs.org) | Draws 3D in a browser |
| [VRM 1.0](https://github.com/vrm-c/vrm-specification) | An open file format for characters: bones, five emotions, mouth shapes |
| [three-vrm](https://github.com/pixiv/three-vrm) | Loads a VRM character into three.js |
| **Buddy SDK** | **What the character does while you talk to it** |

That last part is:

- **Talk phases.** Listening, thinking, speaking and five more, each with its own look.
- **A mouth that keeps time.** It follows the loudness of the voice at the player's own clock, and shuts at once when
  you interrupt.
- **More feelings.** Eight on top of VRM's five and neutral, such as laughing, shy and silly. Each has a fallback, so any VRM
  model with the standard expressions can show them.
- **Signs of life.** Blinks, breathing, glances and simple moves such as a nod or a twirl, with no animation files needed.
- **Four legs.** A profile that puts animals on the same skeleton.
- **One set of names.** An app sends small JSON updates, and any character or renderer that knows the names can follow them.
  So a character made for one app can work in the next.

A buddy is still an ordinary `.vrm` file.

**Read it: [SPEC.md](SPEC.md)**, and [the profile for four-legged buddies](docs/quadruped.md).

## Status

This is early. The names can still change, and nothing is on npm yet. If you make avatars, voice
apps or games, we want to know what's missing or wrong:
[open an issue](https://github.com/screentimegames/buddysdk/issues).

## Try it

You need [Bun](https://bun.sh).

```sh
bun install
bun run demo       # then open the address it prints
bun run check      # types and tests
```

The demo has a control for each part of the standard, and opens your own `.vrm` file too.

## Use it

Install a release from GitHub (`three` and `@pixiv/three-vrm` are only needed for `buddysdk/three`):

```sh
npm install github:screentimegames/buddysdk#v2026.12.2 three @pixiv/three-vrm
```

Releases are dated: `vYYYY.M.N` is the N-th release of that month. Pin one, because names can still
change between them; [the release notes](https://github.com/screentimegames/buddysdk/releases) say when something breaks.
It ships as TypeScript source, so TypeScript needs `allowImportingTsExtensions`.

```ts
import { createBuddyState } from 'buddysdk'
import { createVrmBuddy } from 'buddysdk/three'

const brain = createBuddyState()
const buddy = await createVrmBuddy(canvas, '/buddy.vrm')
brain.subscribe(update => buddy.update(update)) // only the fields that changed
requestAnimationFrame(function frame() { brain.tick(); requestAnimationFrame(frame) })

brain.phase('thinking')
brain.feel('happy', { intensity: 0.5 })
brain.envelope({ windowMs: 50, envelope: loudness }, () => audio.currentTime) // the mouth
```

If your voice stack emits `turn`, `level` and `reply` events (`src/events.ts` has their shapes),
`followTalk(talk, brain)` makes those calls for you.

A renderer keeps the last value of every field. `open` is already the mouth, 0 shut to 1 open;
scale it to your model and nothing more.

[docs/sdk.md](docs/sdk.md) covers the rest.

## Characters

Bring your own. The two samples here, a skeleton and a four-legged Box Pup, are built in code to test
the standard. No other characters are included.

## Contributing

The standard is meant to be shared, so open an issue before a change to its names: say what the name
means, why VRM doesn't already cover it, and what a renderer that doesn't know it should do.
Only contribute models and art you made or that are CC0.

## License

Buddy SDK is from [Screentime Games](https://screentime.games), under the [Apache-2.0](LICENSE) license.

An independent project, not affiliated with or endorsed by the VRM Consortium.
