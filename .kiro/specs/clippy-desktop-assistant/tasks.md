# Implementation Plan

Status note: this spec documents Clippy as built. Checked items exist in the code and were exercised, including against the live model in a browser. Unchecked items are known gaps.

- [x] 1. Chat
  - [x] 1.1 Streaming replies from Gemini with conversation history
  - [x] 1.2 Notepad text sent as context, with a "Reading Notepad" badge
  - [x] 1.3 Error display
  - _Requirements: 1.1 to 1.4_

- [x] 2. Action protocol
  - [x] 2.1 System prompt describing each action
  - [x] 2.2 Lenient parser and a display filter that hides action text while streaming
  - [x] 2.3 Action runner that validates input and returns notes
  - [x] 2.4 Run actions once, outside state updaters
  - _Requirements: 2.1 to 2.4, 6.1, 6.2, 8.1 to 8.3_

- [x] 3. Drawing in Paint
  - [x] 3.1 Shape format and a validated drawing function
  - [x] 3.2 Queue in a store, drained and drawn one shape at a time
  - [x] 3.3 Ready-made drawings for cat, dog, fish, bird, rabbit and duck, with colour override
  - [x] 3.4 Intent rule that forces the ready-made animal
  - _Requirements: 3.1 to 3.6_

- [x] 4. Files and folders
  - [x] 4.1 Create folders and files, including nested paths and friendly names
  - [x] 4.2 Name sanitising and `(2)` naming
  - [x] 4.3 Open File Explorer after changes
  - _Requirements: 4.1 to 4.6_

- [x] 5. Videos
  - [x] 5.1 `play-video` action and media store with `requestId`
  - [x] 5.2 Fix paused-at-0:00 autoplay bug (play on `canplay`)
  - [x] 5.3 Intent rule for specific videos, with negative cases
  - _Requirements: 5.1 to 5.4_

- [x] 6. Voice
  - [x] 6.1 Speech recognition input and spoken replies
  - _Requirements: 7.1 to 7.3_

- [ ] 7. Move Gemini calls behind a server
  - [ ] 7.1 Small server or serverless function that holds the key and forwards requests
  - [ ] 7.2 Remove `VITE_GEMINI_API_KEY` from the client bundle
  - _Requirements: 8.1_

- [ ] 8. Commit an automated test suite
  - [ ] 8.1 Parser, `applyIntents` (including negative cases) and `runActions`
  - [ ] 8.2 `drawShape` with a fake canvas context

- [ ] 9. More ready-made drawings (for example horse, turtle, butterfly)
  - _Requirements: 3.1_

- [ ] 10. Let Clippy edit existing files, not only create them
  - _Requirements: 4.3_
