# Project structure

```
src/
  App.tsx                 boot -> lock screen -> desktop
  main.tsx                React entry (StrictMode)
  index.css               global styles and the CSS reset
  components/
    boot/ lockscreen/     boot animation and sign-in screen
    desktop/              wallpaper, desktop icons, context menu
    taskbar/ startmenu/   taskbar, clock, Start button and menu
    windows/XPWindow.tsx  window chrome: drag, resize, minimize, maximize
  apps/                   one file per program, routed by AppRouter.tsx
  store/                  Zustand stores and the virtual file system
  lib/                    gemini.ts, clippyActions.ts, clippyIntents.ts,
                          paintDraw.ts, paintPresets.ts
public/icons/             PNG and SVG icons (credits in public/icons/README.md)
.kiro/                    steering, specs and hooks for this project
```

## Adding a new program

All of these are required, or the program will not appear or will crash:

1. Add its id to the `AppId` union in `src/store/windowStore.ts`.
2. Add its default window (title, size, minimum size, icon) to `APP_DEFAULTS` in the same file. `APP_IDS` is derived from it and is how Clippy validates app names.
3. Create `src/apps/<Name>App.tsx` and add a `case` for it in `src/apps/AppRouter.tsx`.
4. Add a desktop icon in the `ICONS` array in `src/components/desktop/DesktopIcons.tsx`.
5. Add a Start menu entry in `src/components/startmenu/StartMenu.tsx`.
6. Add the icon to `public/icons/` and credit its source in `public/icons/README.md`.
7. If Clippy should be able to open it, add its id to the valid app list in the system prompt in `src/lib/gemini.ts`.

## Conventions

- One window per program. `openWindow` focuses an existing window instead of opening a second one.
- Programs talk to each other through stores, not by importing each other's components.
- Keep a program's logic in its own file. Put anything Clippy also needs (drawing, actions) in `src/lib/`.
