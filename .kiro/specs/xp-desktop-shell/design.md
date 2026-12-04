# Design Document

## Overview

The shell is a small React tree plus three Zustand stores. `App.tsx` moves through boot, lock screen and desktop. The desktop renders icons and one `XPWindow` per open window. Each window hosts a program chosen by `AppRouter`. Programs never import each other; they share state through stores and the virtual file system.

## Architecture

```
App.tsx
  BootScreen -> LockScreen -> Desktop
                               DesktopIcons      (double-click -> openWindow)
                               XPWindow[]        (one per entry in windowStore)
                                  AppRouter -> <Program />
                               Taskbar + StartMenu

Stores / state
  systemStore   boot phase, Start menu open/closed
  windowStore   open windows, z-order, position, size, minimized/maximized
  fileSystem    in-memory tree of drives, folders and files
  notepadStore  current document (shared with Clippy)
  paintStore    queue of shapes to draw (from Clippy)
  mediaStore    pending video request (from Explorer and Clippy)
```

## Components and Interfaces

- **windowStore**: `openWindow(appId)`, `closeWindow`, `minimizeWindow`, `maximizeWindow`, `restoreWindow`, `focusWindow`, `updatePosition`, `updateSize`. `APP_DEFAULTS` holds each program's default title, size and icon; `APP_IDS` is derived from it.
- **XPWindow**: draws the title bar and eight resize handles, and turns mouse movement into `updatePosition` and `updateSize`. It enforces the minimum size.
- **DesktopIcons**: renders icons from a list, handles selection, dragging and the desktop context menu, and stores positions in `localStorage`.
- **fileSystem**: `getNode`, `listChildren`, `createFolder`, `createFile`, `updateFile`, `renameNode`, `moveToRecycleBin`, `restoreFromRecycleBin`, `emptyRecycleBin`, `resolvePath`, `getDisplayPath`. Every mutation dispatches a `filesystemchange` window event.

## Data Models

```ts
interface FsNode {
  id: string; name: string
  type: 'drive' | 'folder' | 'file' | 'recycled'
  parentId: string | null
  icon: string
  children?: string[]   // folders and drives
  content?: string      // text files; video files hold a "__VIDEO__:<key>" marker
  size?: string; modified: string
}
interface WindowState {
  id: string; appId: AppId; title: string; icon: string
  x: number; y: number; width: number; height: number
  minWidth: number; minHeight: number
  isMinimized: boolean; isMaximized: boolean; zIndex: number
}
```

## Decisions

- **In-memory file system.** It keeps the demo simple and removes any storage or privacy concern. The cost is that files vanish on reload.
- **One window per program.** It matches the simple mental model of the demo and makes "open this program" idempotent, which Clippy relies on.
- **Stores instead of props.** A program can be opened later than the request for it (Clippy asks Paint to draw before Paint exists), so requests wait in a store until the program mounts.

## Error Handling

- Creating a duplicate name returns `undefined` and the caller tells the user.
- Opening an unknown app id is rejected before it reaches `openWindow`, because `APP_DEFAULTS[appId]` would be undefined.

## Testing Strategy

There is no automated suite yet. Behaviour is checked by loading the app in a browser: sign in, open each program, drag and resize, create and rename files, and watch Explorer update. See the open tasks for adding automated checks.
