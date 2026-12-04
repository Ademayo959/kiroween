# Design Document

## Overview

Kiro Studio is one React component (`src/apps/KiroApp.tsx`) built from a few small pieces: `XPButton`, `Progress`, `Dialog`, `TreeRow` and `TaskChecklist`. Its state is a map of files, a list of specs and a list of open tabs. It calls Gemini through `generateText` and writes results with the shared file system module.

## Architecture

```
KiroApp
  state: files {key -> KiroFile}, specs [{id,title,keys}], tabs[], active, wizard, log[]
  Menu bar / Toolbar
  Project Explorer   TreeRow x N      (Workspace > Specs / Steering / Hooks > files)
  Editor             textarea | TaskChecklist (tasks.md)
  Output window      log lines
  Status bar
  Dialog: New Spec Wizard (steps 1-3), About
  Splash (first 1.8 s)

New Spec Wizard
  step 1 describe -> step 2 name -> step 3 generate
                                       |
                    generateText(system, prompt) x3
                       requirements -> design (sees requirements)
                                    -> tasks (sees requirements + design)
                                       |
                    saveToDisk()  ->  fileSystem: My Documents\Kiro Projects\<name>\*.md
```

## Components and Interfaces

- `generateText(system, prompt)` in `src/lib/gemini.ts`: one `generateContent` call with a system instruction. It throws an `Error` carrying the API's message.
- `saveToDisk(file)`: walks `file.dir` from My Documents, creating each folder if missing, then creates or updates the file. Returns the folder's display path.
- `promptFor(doc, idea, done)`: builds the prompt for each document. Requirements use the "User Story / WHEN ... THEN the system SHALL ..." form, designs use fixed section headings, and tasks use the exact `- [ ] 1. Title` and `  - [ ] 1.1 Sub-task` format so the checklist can parse them.
- `TaskChecklist`: parses `- [ ]` and `- [x]` lines, renders checkboxes, and rewrites a single line on toggle.

## Data Models

```ts
interface KiroFile { key: string; name: string; dir: string[]; content: string }
interface Spec     { id: string; title: string; keys: string[] }
interface Wizard   { step: 1|2|3; description: string; name: string;
                     running: boolean; progress: number; error: string;
                     done: boolean; savedTo: string }
```

## Decisions

- **Create the three files before generating.** The user sees the spec appear and fill in, and a failure part-way leaves something useful instead of nothing.
- **Sequential, dependent generation.** Design and tasks are better when they can see what came before, at the cost of three round trips.
- **Wizard, not a chat.** A Next/Back wizard is the genuine 2001 pattern and keeps the flow predictable.
- **Strip a wrapping code fence** from model output, because models often wrap Markdown in one.
- **Everything lives in the in-memory file system**, so Save needs no new storage layer.

## Error Handling

- A failed call shows the API message in the wizard and the Output window. Nothing is retried automatically.
- Cancel sets a flag that stops the loop before the next document. A request already in flight finishes and its result is discarded by the wizard.
- If a folder cannot be created (for example a file already has that name), Save and Save All log the failure in the Output window. The wizard's final automatic save does not yet report it; this is an open task.

## Testing Strategy

The build and lint pass for the file. The wizard needs a live API key and has not yet been exercised end to end in a browser, and neither has the window layout; both are open tasks. A fake `generateText` would let the wizard be tested without the network.
