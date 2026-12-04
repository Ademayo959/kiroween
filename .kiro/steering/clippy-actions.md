---
inclusion: manual
---

# Clippy action protocol

Include this file (type `#clippy-actions` in chat) when adding or changing something Clippy can do on the desktop.

## How an action travels

1. `streamChat` in `src/lib/gemini.ts` streams the model's reply. The system prompt there tells the model the exact action formats.
2. `parseActions` pulls out each `<action>{...}</action>` block. The JSON parser tolerates trailing commas. `stripActions` hides blocks, including half-streamed ones, from the chat bubble.
3. `applyIntents` in `src/lib/clippyIntents.ts` checks the user's own words for two clear requests ("draw a known animal", "play a specific video") and corrects or adds the action when the model forgot or got it wrong.
4. `runActions` in `src/lib/clippyActions.ts` validates every field and performs the action through the stores. It returns a note for each thing that happened or failed, and Clippy shows those notes.

## Adding a new action

1. Describe the exact JSON in the system prompt in `src/lib/gemini.ts`, with one example.
2. Add a `case` to `runActions`. Validate every field as untrusted input, cap sizes, and push a note when something fails.
3. Make the receiving program react to a store, not to a direct call. If the program may not be open yet, the store must hold the request until it mounts.
4. Make repeated identical requests work. `mediaStore.requestId` exists for this reason.
5. Never run actions inside a React state updater. StrictMode runs updaters twice in development, which would repeat the action.
6. If the model tends to forget the action, add a keyword rule to `applyIntents` and write a test for the cases where it must not fire (for example "launch notepad" must not play a video).

## Current actions

`open`, `notepad-set`, `notepad-append`, `notepad-clear`, `paint-draw` (a `subject` from the ready-made animals, or custom `shapes`), `fs-create-folder`, `fs-create-file`, `play-video`.

#[[file:src/lib/clippyActions.ts]]
