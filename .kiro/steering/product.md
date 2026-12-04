# Product: Re:OS

Re:OS is a web-based resurrection of the Windows XP desktop, built for the Kiroween hackathon (Resurrection track). It is not an operating system. It is a browser app that simulates the desktop, then adds modern AI to the classic programs.

The idea: what if the software we grew up with had today's AI?

## What the user sees

1. A boot screen, then a lock screen where they click the Administrator account.
2. A Bliss-wallpaper desktop with icons, a taskbar, a Start menu and a clock.
3. Draggable, resizable windows hosting small programs: Notepad, Paint, Calculator, File Explorer, Internet Explorer, Command Prompt, Winamp, Solitaire, Windows Media Player, Clippy and Kiro Studio.

## Principles

- **Authenticity first.** Recreate the Luna look (blue title bars, beige surfaces, Tahoma, glossy start button) and the real icons. Do not drift into a modern SaaS style with an XP colour palette.
- **Working over decorative.** Prefer a control that does something over one that only looks right. Remove or clearly disable anything that does nothing.
- **AI lives inside the programs.** Clippy operates the other programs for the user (write in Notepad, draw in Paint, create files, play videos). Kiro Studio uses AI to turn an idea into a spec. AI is never only a chat box bolted onto the desktop.
- **Few polished apps beat many shallow ones.**
- **Be honest on screen.** When Clippy cannot do something, or something fails, say so instead of pretending.

## Out of scope

- Real file storage. The file system is an in-memory simulation and resets on reload.
- A real server. All AI calls are made from the browser.
- Mobile layouts. The desktop assumes a pointer and a large screen.
