# Requirements Document

## Introduction

Clippy is the resurrected Office Assistant, powered by the Gemini API. It is more than a chat box: it can operate the other programs on the desktop. It writes into Notepad, draws in Paint, creates folders and files, plays videos in Windows Media Player and opens programs. It must always report honestly what it did.

## Requirements

### Requirement 1

**User Story:** As a user, I want to chat with Clippy and have it remember the conversation, so that I can ask follow-up questions.

#### Acceptance Criteria

1. WHEN the user sends a message THEN the system SHALL stream Clippy's reply into the chat as it arrives.
2. WHEN the user sends another message THEN the system SHALL include the earlier messages of the conversation in the request.
3. WHEN Notepad contains text THEN the system SHALL send the first 3000 characters to the model as context and SHALL show that Clippy is reading Notepad.
4. IF the request fails THEN the system SHALL show the error message and SHALL remove the empty reply bubble.

### Requirement 2

**User Story:** As a user, I want Clippy to act on the desktop, not just describe what to do, so that I can ask for things in plain English.

#### Acceptance Criteria

1. WHEN the model's reply contains action blocks THEN the system SHALL carry them out after the reply finishes streaming, and SHALL carry out each action once.
2. WHEN the user asks Clippy to open a program THEN the system SHALL open it, but only if the program is a known one.
3. WHEN the user asks Clippy to write, add to or clear the Notepad text THEN the system SHALL open Notepad and update its text immediately, even if the user has typed since.
4. The chat bubble SHALL NOT show the raw action text, including while it is still streaming in.

### Requirement 3

**User Story:** As a user, I want Clippy to draw pictures in Paint, so that I can ask for "a cat" and see one.

#### Acceptance Criteria

1. WHEN the user asks Clippy to draw a cat, dog, fish, bird, rabbit or duck THEN the system SHALL open Paint and draw the ready-made drawing of that animal, even if the model forgot to ask for it or invented its own shapes.
2. WHEN the user names a colour (for example "purple fish") THEN the system SHALL draw that animal's body in that colour.
3. WHEN the user asks for anything else (a house, a tree, a face) THEN the system SHALL draw the shapes the model provides, up to 300 shapes.
4. The system SHALL draw one shape at a time so the user can watch, and SHALL show "Clippy is drawing..." while shapes remain.
5. IF a shape is malformed THEN the system SHALL ignore it and SHALL NOT stop drawing the rest.
6. IF Paint is closed when the request arrives THEN the shapes SHALL wait and be drawn once Paint opens.

### Requirement 4

**User Story:** As a user, I want Clippy to create folders and files for me, so that I can organise my documents by asking.

#### Acceptance Criteria

1. WHEN the user asks for a folder THEN the system SHALL create it in the requested place (My Documents by default) and SHALL open File Explorer.
2. WHEN the requested path has missing folders (for example `My Documents/Projects/2001`) THEN the system SHALL create them.
3. WHEN the user asks for a file THEN the system SHALL create it with the requested text content.
4. IF a file with that name already exists THEN the system SHALL create `name (2).ext` instead of replacing or failing.
5. IF a folder with that name already exists THEN the system SHALL say so and SHALL NOT create a duplicate.
6. The system SHALL remove characters Windows does not allow from names, and SHALL add `.txt` when a file name has no extension.

### Requirement 5

**User Story:** As a user, I want Clippy to play the videos on this computer, so that I can say "play the space shuttle video".

#### Acceptance Criteria

1. WHEN the user asks for a specific video (Rick Astley, the Space Shuttle launch, or Bill Gates) THEN the system SHALL play that video in Windows Media Player, even if the model chose a different one or chose none.
2. WHEN the user asks for "a video" without naming one THEN the system SHALL play one the model chooses, or at least open Windows Media Player.
3. WHEN the user asks for the same video twice THEN the system SHALL react both times.
4. WHEN the user mentions something unrelated that happens to contain a trigger word (for example "launch notepad" or "play solitaire") THEN the system SHALL NOT play a video.

### Requirement 6

**User Story:** As a user, I want Clippy to tell me the truth about what happened, so that I can trust it.

#### Acceptance Criteria

1. WHEN an action succeeds or fails in a way the user should know about THEN the system SHALL add a short line to Clippy's reply, for example "Created folder X in My Documents."
2. IF Clippy is asked for a program, video or drawing it does not have THEN the system SHALL say so instead of silently doing nothing.

### Requirement 7

**User Story:** As a user, I want to talk to Clippy, so that I can use it hands-free.

#### Acceptance Criteria

1. WHEN the user presses the microphone button THEN the system SHALL listen, put the transcript in the box and send it.
2. WHILE voice mode is on THEN the system SHALL read Clippy's replies aloud.
3. IF the browser does not support speech recognition THEN the system SHALL hide the microphone button.

### Requirement 8

**User Story:** As the project owner, I want model output treated as untrusted, so that a bad reply cannot break or abuse the desktop.

#### Acceptance Criteria

1. The system SHALL validate every field of every action before using it.
2. The system SHALL render model text as plain text and SHALL NOT render it as HTML.
3. The system SHALL cap shape counts and file sizes.
