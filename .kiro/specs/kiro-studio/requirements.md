# Requirements Document

## Introduction

Kiro Studio is Kiro imagined as a desktop program from 2001, living inside Re:OS. It uses the conventions of that era: a splash screen, menus, a flat toolbar, a project tree with `[+]` boxes, tabbed documents, an Output window, a status bar and a Next/Back wizard. It is also a working tool: it turns a plain-language idea into a spec made of requirements, a design and an implementation plan, and saves the result into the Re:OS file system.

## Requirements

### Requirement 1

**User Story:** As a user, I want Kiro Studio to open like a real 2001 program, so that it fits the desktop.

#### Acceptance Criteria

1. WHEN the program opens THEN the system SHALL show a splash screen for about two seconds, then the workspace.
2. The workspace SHALL show a menu bar, a toolbar, a Project Explorer tree, a tabbed editor, an Output window and a status bar.
3. The Project Explorer SHALL start with one sample spec, two steering files and one hook file so the workspace is never empty.
4. WHEN the user double-clicks a file in the tree THEN the system SHALL open it in a tab.
5. WHEN the user closes a tab THEN the system SHALL activate a remaining tab, or show a hint if none remain.

### Requirement 2

**User Story:** As a user, I want a wizard that walks me through creating a spec, so that I only have to describe my idea.

#### Acceptance Criteria

1. WHEN the user chooses File > New Spec Wizard (or the toolbar button) THEN the system SHALL open a three-step wizard with Back, Next and Cancel buttons.
2. WHILE the description has fewer than five characters THEN Next SHALL be disabled on step 1.
3. WHEN the user moves to step 2 THEN the system SHALL suggest a spec name made from the description, and SHALL show where the files will be saved.
4. WHEN the user clicks Cancel or closes the wizard THEN the system SHALL stop generating after the request in progress.

### Requirement 3

**User Story:** As a user, I want Kiro to write the three documents for me, so that I get a spec without writing one by hand.

#### Acceptance Criteria

1. WHEN generation starts THEN the system SHALL create `requirements.md`, `design.md` and `tasks.md` in the tree immediately, with a placeholder, and open `requirements.md`.
2. The system SHALL generate the documents in order, using the earlier documents as input to the later ones.
3. WHILE generating THEN the system SHALL show a progress bar and log each step in the Output window.
4. IF generation fails before any document is produced THEN the system SHALL remove the empty spec and show the error.
5. IF generation fails after some documents are produced THEN the system SHALL keep them, mark the missing ones as not generated, and show the error.
6. WHEN generation completes THEN the Finish button SHALL be enabled and the wizard SHALL say where the files were saved.

### Requirement 4

**User Story:** As a user, I want my spec saved as real files, so that I can open it in other programs.

#### Acceptance Criteria

1. WHEN generation completes THEN the system SHALL save the documents under `My Documents\Kiro Projects\<spec name>`.
2. WHEN the user chooses Save or Save All, or presses Ctrl+S while the editor has focus, THEN the system SHALL write the current file or all files to the same location, updating files that already exist.
3. WHEN files are saved THEN they SHALL appear in File Explorer.

### Requirement 5

**User Story:** As a user, I want to tick off tasks, so that the plan doubles as a checklist.

#### Acceptance Criteria

1. WHEN `tasks.md` is open THEN the system SHALL show it as a checklist by default, with a button to switch to the Markdown source.
2. WHEN the user ticks or unticks a task THEN the system SHALL rewrite that line of the Markdown (`- [ ]` and `- [x]`) and keep nested tasks indented.

### Requirement 6

**User Story:** As a user, I want the wizard and dialogs to look like XP dialogs, so that the 2001 feel is consistent.

#### Acceptance Criteria

1. Dialogs SHALL have a blue title bar with a close button and XP-style push buttons, with the default button highlighted.
2. The wizard SHALL show a banner panel on the left with the Kiro ghost.
3. The progress bar SHALL use green segmented blocks.
4. Help > About SHALL show a version and build date in 2001.
