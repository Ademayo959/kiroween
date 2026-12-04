# Tech stack and conventions

## Stack

- React 19 and TypeScript 6 (strict), built with Vite 7
- Tailwind CSS 4 (via `@tailwindcss/vite`)
- Zustand 5 for shared state, Framer Motion for animation
- Google Gemini API for AI, called straight from the browser (`src/lib/gemini.ts`)

## Commands

- `npm run dev` starts the dev server. React StrictMode is on, so effects run twice in development.
- `npm run build` runs `tsc -b` and then `vite build`. It must pass before work is considered done.
- `npm run lint` runs ESLint. It currently reports older `react-hooks` errors in `src/components/boot/BootScreen.tsx` and `src/components/desktop/DesktopIcons.tsx`. Do not treat those as regressions, and do not add new ones.
- There is no automated test suite yet.

## TypeScript rules that the build enforces

- `noUnusedLocals` and `noUnusedParameters`: remove anything unused.
- `verbatimModuleSyntax`: import types with `import type` or an inline `type` modifier.
- `erasableSyntaxOnly`: no enums, no parameter properties.

## Secrets

- The Gemini key lives in `.env` as `VITE_GEMINI_API_KEY`. `.env` is git-ignored and must never be committed or pasted into chat, source files or logs.
- Anything prefixed `VITE_` is compiled into the public JavaScript bundle. The key is therefore visible to anyone who loads a deployed build. Restrict it by HTTP referrer in Google AI Studio, or move the calls behind a small server.
- Never add the `.kiro/` directory to `.gitignore`. The hackathon requires it in the repository.

## AI integration

- Model: `gemini-3.5-flash-lite`. Model names change often; list the models available to the key before changing it.
- Chat uses server-sent-event streaming. One-shot generation (Kiro Studio) uses `generateContent`.
- Treat all model output as untrusted text. Validate every field before acting on it, and never render it as HTML.

## State

- Window state: `src/store/windowStore.ts`. Cross-app state: `notepadStore`, `paintStore`, `mediaStore`.
- The virtual file system is plain module state in `src/store/fileSystem.ts`. It announces changes with a `filesystemchange` window event, and open Explorer windows listen for it.
