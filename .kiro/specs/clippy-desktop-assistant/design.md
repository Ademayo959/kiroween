# Design Document

## Overview

A reply from the model passes through four small stages, each in its own module, and ends in the stores that the programs already watch. Clippy never reaches into another program's components.

## Architecture

```
user message
   |
   v
streamChat (gemini.ts)  --- SSE chunks ---> chat bubble (action text hidden by stripActions)
   |  full reply text
   v
parseActions            lenient JSON, one object per <action> block
   |
   v
applyIntents            user's own words fix or add a draw / play action
   |
   v
runActions              validates, acts through stores, returns notes
   |
   +--> windowStore.openWindow         open programs
   +--> notepadStore                   write, append, clear
   +--> paintStore.enqueue             shapes (PaintApp drains and draws them)
   +--> fileSystem.createFolder/File   then opens File Explorer
   +--> mediaStore.playVideo           then opens Windows Media Player
```

## Components and Interfaces

- **`src/lib/gemini.ts`**: the system prompt (personality and the exact action JSON), `streamChat`, `parseActions`, `stripActions`, and `generateText` (one-shot, used by Kiro Studio).
- **`src/lib/clippyIntents.ts`**: `applyIntents(userText, actions)`. It detects "draw" plus a known animal, and "play/watch/show/open" plus a specific video, and corrects the model's actions.
- **`src/lib/clippyActions.ts`**: `runActions(actions): string[]`. One `case` per action type. It resolves folder paths (friendly names such as "My Pictures", nested paths, DOS paths), sanitises names and picks free names.
- **`src/lib/paintPresets.ts`**: hand-authored shape lists for cat, dog, fish, bird, rabbit and duck, with a body-colour parameter. `animalName` maps aliases ("kitten" to "cat").
- **`src/lib/paintDraw.ts`**: `drawShape(ctx, shape)` for `clear`, `line`, `rect`, `ellipse`/`circle`, `polygon`, `polyline`, `curve` and `text`. Every number and colour is validated.
- **`PaintApp`**: moves queued shapes into a local list and draws one every 45 ms.
- **`WindowsMediaPlayerApp`**: subscribes to `mediaStore.requestId`.

## Data Models

```ts
type ParsedAction = { type: string; [key: string]: unknown }  // untrusted
type Shape        = { type: string; [key: string]: unknown }  // untrusted, validated in drawShape
```

Action types: `open`, `notepad-set`, `notepad-append`, `notepad-clear`, `paint-draw` (`subject` and optional `color`, or `shapes`), `fs-create-folder`, `fs-create-file`, `play-video`.

## Decisions

- **Ready-made animals instead of model-drawn ones.** In live tests the lite model sometimes skipped the drawing action and otherwise produced only 13 to 16 thin shapes. Hand-drawn presets are reliable and look good, and the model only has to name the animal. Anything else still goes through free-form shapes.
- **Intent fallback.** The model is not deterministic. For two requests that are unambiguous in the user's own words, the system does not depend on the model remembering.
- **Actions run once, outside React state updaters.** StrictMode runs updaters twice in development, which would draw and create things twice.
- **`requestId` on the media store.** Without it, asking for the same video twice, or asking while the player is already open, would not trigger anything.
- **Autoplay starts on the video's `canplay` event.** An earlier version consumed the "play" flag in an effect that React ran twice in development, leaving the video loaded but paused.
- **Notes instead of silence.** Each failure returns a sentence that is shown to the user.

## Error Handling

| Failure | Behaviour |
| --- | --- |
| API error or network error | Show the message, remove the empty bubble |
| Unparseable action JSON | The action is dropped; trailing commas are tolerated |
| Unknown app, video or animal | A note is added to the reply |
| Malformed shape | Ignored; the rest still draws |
| Name clash | `name (2).ext` for files; a note for folders |
| Autoplay blocked by the browser | The video stays paused and the user presses Play |

## Testing Strategy

- During development the action runner, intent rules and drawing code were exercised with throwaway Node scripts (parsing, nested folders, duplicate names, every shape type, malformed input, unknown apps, and negative cases such as "launch notepad").
- End to end, a headless browser typed into Clippy against the live model and checked the Paint canvas and the video element.
- Those scripts are not in the repository. Turning them into a committed test suite is an open task.
