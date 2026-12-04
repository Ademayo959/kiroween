# Requirements Document

## Introduction

The desktop shell is the foundation of Re:OS. It recreates the Windows XP experience in the browser: a boot sequence, a sign-in screen, a desktop with icons, a taskbar with a Start menu, and a window manager that hosts the programs. It also provides a simulated file system that the programs share.

## Requirements

### Requirement 1

**User Story:** As a visitor, I want to boot and sign in like on a real XP machine, so that the experience feels familiar from the first second.

#### Acceptance Criteria

1. WHEN the page loads THEN the system SHALL show a boot sequence and then a lock screen with an Administrator account.
2. WHEN the user clicks the Administrator account THEN the system SHALL show the desktop with the Bliss wallpaper.

### Requirement 2

**User Story:** As a user, I want programs to open in real windows, so that I can work with several at once.

#### Acceptance Criteria

1. WHEN the user double-clicks a desktop icon THEN the system SHALL open that program in a window.
2. WHEN a program is already open THEN opening it again SHALL bring the existing window to the front instead of opening a second one.
3. WHEN the user drags a title bar THEN the system SHALL move the window and keep at least part of it on screen.
4. WHEN the user drags a window edge or corner THEN the system SHALL resize the window and SHALL NOT shrink it below its minimum size.
5. WHEN the user minimizes a window THEN the system SHALL hide it and keep its taskbar button; clicking that button SHALL restore it.
6. WHEN the user maximizes a window THEN the system SHALL fill the area above the taskbar.
7. WHEN the user clicks a window THEN the system SHALL bring it to the front.

### Requirement 3

**User Story:** As a user, I want a taskbar and Start menu, so that I can launch and switch between programs.

#### Acceptance Criteria

1. WHEN a window is open THEN the taskbar SHALL show a button for it, with the program's icon and title.
2. WHEN the user clicks the Start button THEN the system SHALL show the Start menu listing the programs.
3. WHEN the user clicks outside the Start menu THEN the system SHALL close it.
4. The taskbar SHALL show the current time.

### Requirement 4

**User Story:** As a user, I want to arrange my desktop, so that it feels like mine.

#### Acceptance Criteria

1. WHEN the user drags a desktop icon THEN the system SHALL move it and SHALL remember its position after a reload.
2. WHEN the user right-clicks the desktop THEN the system SHALL show a context menu.

### Requirement 5

**User Story:** As a user, I want a file system I can browse and change, so that Notepad, Explorer, Media Player and Clippy all share the same files.

#### Acceptance Criteria

1. WHEN the user opens File Explorer THEN the system SHALL show My Computer, drives C: and D:, and My Documents with its subfolders.
2. WHEN the user creates a folder or text document THEN it SHALL appear in every open Explorer window without a manual refresh.
3. WHEN the user renames an item THEN the system SHALL update its name everywhere.
4. WHEN the user deletes an item THEN the system SHALL move it to the Recycle Bin, and emptying the Recycle Bin SHALL remove it permanently.
5. WHEN the user opens a text file THEN the system SHALL open it in Notepad.
6. WHEN the user opens a video file THEN the system SHALL play it in Windows Media Player.
7. IF a folder already contains an item with the requested name THEN the system SHALL refuse to create a duplicate and SHALL tell the user.
8. The file system MAY reset when the page reloads.

### Requirement 6

**User Story:** As a judge or viewer, I want the programs to look and behave like their originals, so that the resurrection is convincing.

#### Acceptance Criteria

1. The system SHALL use the Luna look: blue title bars, beige surfaces, Tahoma, bevelled controls.
2. The system SHALL NOT use emojis as icons.
3. WHEN a program has a recognisable original icon THEN the system SHALL use that icon and credit its source.
