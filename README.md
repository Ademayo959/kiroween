# reos 🪟📎

**Windows XP, resurrected with an agentic AI Clippy.**

reos is Windows XP rebuilt in the browser. Living inside it is **reos Clippy**, an AI agent that can actually use the desktop. Tell him what you want in plain english and he does it, instead of just saying "it looks like you're writing a letter" and doing nothing.

Built for the **Kiroween Hackathon** (Resurrection category).

## Inspiration

I never used Windows XP. By the time I got into computers it was long gone, so I only knew it from screenshots, memes and old videos. But it always looked so much more alive than modern OSes: the glossy green Start button, the blue title bars, the rolling hills wallpaper. And nothing in tech is deader than XP, so for the Resurrection category it was an easy pick.

Then there's Clippy, the most hated helper in computing history, whose whole job was to pop up and do nothing. So I asked: what if Clippy finally got to be useful?

## What Clippy can do

- Open and close apps
- Write letters in Notepad
- Save files
- Search the internet
- Open reos inside reos (XP running inside XP)

## Apps included

- Notepad
- Windows Media Player
- Solitaire
- Internet Explorer

## Tech stack

- TypeScript
- Tailwind CSS
- Gemini 3.8-flash (powers Clippy)
- Kiro IDE (used to build the project, see the `.kiro` folder)

Every app in reos exposes actions Clippy can call (open, close, write, save, search), and the model picks which ones to use based on what you ask. A strict system prompt keeps him focused on being a helpful desktop assistant.

## Run it locally

**Requirements:** Node.js 18 or newer, and a Gemini API key.

1. Clone the repo:

   ```bash
   git clone https://github.com/YOUR-USERNAME/YOUR-REPO.git
   cd YOUR-REPO
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root and add your Gemini API key:

   ```
   GEMINI_API_KEY=your_key_here
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open the local URL shown in your terminal.

## How to try it

1. Open reos in your browser (Chrome recommended).
2. Turn on Clippy's voice mode and allow microphone access, or type to him instead.
3. Try things like:
   - "Create a file called hello and save it"
   - "Open Notepad and write a letter to my friend, then save it"
   - "Open Internet Explorer and search for the weather in Lagos"
   - "Open Solitaire", then "Close it"
   - "Open reos in Internet Explorer"

## How Kiro was used

reos was built entirely in the **Kiro IDE**, mostly through vibe-coding.

- **Plan first, then build one feature at a time.** I planned the whole project before writing code, then built each feature on top of the last. My teammate and I kept adding to the same codebase this way.
- **Reference images for the XP look.** I gave Kiro screenshots of Windows XP and iterated window by window (Notepad, Media Player, Solitaire, Internet Explorer) until each one matched.
- **Clippy's agent layer.** Kiro built the actions he can call and the code connecting him to the rest of the desktop, and it drafted his system prompt.
- **Timeline and credits.** The build took about 5 to 7 days, using the Kiro free plan and then the hackathon credits.

I did not use MCP servers, property-based testing, custom agents or Kiro powers.

## Challenges

- **The look.** XP is nostalgic for a lot of people, so if the gradients, bevels or spacing were slightly off, they'd notice. Lots of reference images and tweaking got it right.
- **Keeping Clippy under control.** An AI controlling a UI can do dumb things at the worst time, so he has a strict system prompt that spells out what he can and can't do.

## What's next

More apps for Clippy to control, and more things for him to do.

## Team

- Adeleye Oluwamayowa ([LinkedIn](https://www.linkedin.com/in/adeleye-mayowa/))
- Ichebi John ([LinkedIn](https://www.linkedin.com/in/john-ichebi-15375a356/))

Both 3rd-year Software Engineering students at the Federal University of Technology, Akure (FUTA).

## License

MIT. See the [LICENSE](LICENSE) file.

Built from Nigeria 🇳🇬
