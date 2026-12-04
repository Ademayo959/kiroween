# Implementation Plan

Status note: this spec was written to document the shell as built. Checked items exist in the code and were exercised in a browser. Unchecked items are known gaps.

- [x] 1. Boot and sign-in
  - [x] 1.1 Boot sequence and lock screen with an Administrator account
  - [x] 1.2 Desktop with the Bliss wallpaper
  - _Requirements: 1.1, 1.2_

- [x] 2. Window manager
  - [x] 2.1 Window store with z-order, minimize, maximize and restore
  - [x] 2.2 `XPWindow` chrome with dragging and eight resize handles
  - [x] 2.3 One window per program; reopening focuses the existing window
  - _Requirements: 2.1 to 2.7_

- [x] 3. Taskbar and Start menu
  - [x] 3.1 Task buttons, clock and tray
  - [x] 3.2 Start menu with outside-click close
  - _Requirements: 3.1 to 3.4_

- [x] 4. Desktop icons
  - [x] 4.1 Selection, dragging and remembered positions
  - [x] 4.2 Desktop context menu
  - _Requirements: 4.1, 4.2_

- [x] 5. Virtual file system
  - [x] 5.1 Drives, My Documents tree, Recycle Bin
  - [x] 5.2 Create, rename, delete and restore, with a change event
  - [x] 5.3 Explorer opens text files in Notepad and videos in Media Player
  - _Requirements: 5.1 to 5.7_

- [x] 6. Programs
  - [x] 6.1 Notepad, Calculator, File Explorer, Internet Explorer, Command Prompt
  - [x] 6.2 Winamp, Solitaire, Paint, Windows Media Player
  - [x] 6.3 Clippy and Kiro Studio (see their own specs)
  - _Requirements: 6.1 to 6.3_

- [ ] 7. Fix the global CSS reset
  - [ ] 7.1 Move `* { margin: 0; padding: 0 }` in `src/index.css` into `@layer base` so Tailwind spacing utilities work
  - [ ] 7.2 Screenshot every program before and after to confirm nothing shifts badly
  - _Requirements: 6.1_

- [ ] 8. Persist the file system across reloads
  - [ ] 8.1 Save the tree to `localStorage` on every change and restore it on load
  - _Requirements: 5.8_

- [ ] 9. Automated checks
  - [ ] 9.1 Add a test runner and cover the file system module
  - [ ] 9.2 Cover window store behaviour (focus order, one window per program)

- [ ] 10. Clear the older lint errors in `BootScreen.tsx` and `DesktopIcons.tsx`
