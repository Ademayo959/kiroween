import type { AppId } from '../store/windowStore'
import NotepadApp from './NotepadApp'
import CalculatorApp from './CalculatorApp'
import FileExplorerApp from './FileExplorerApp'
import InternetExplorerApp from './InternetExplorerApp'
import ClippyApp from './ClippyApp'
import WinampApp from './WinampApp'
import SolitaireApp from './SolitaireApp'
import WindowsMediaPlayerApp from './WindowsMediaPlayerApp'
import PaintApp from './PaintApp'
import CommandPromptApp from './CommandPromptApp'
import KiroApp from './KiroApp'
import PlaceholderApp from './PlaceholderApp'

export default function AppRouter({ appId }: { appId: AppId }) {
  switch (appId) {
    case 'notepad':               return <NotepadApp />
    case 'calculator':            return <CalculatorApp />
    case 'file-explorer':
    case 'my-documents':
    case 'my-computer':
    case 'recycle-bin':           return <FileExplorerApp />
    case 'internet-explorer':     return <InternetExplorerApp />
    case 'clippy':                return <ClippyApp />
    case 'winamp':                return <WinampApp />
    case 'solitaire':             return <SolitaireApp />
    case 'windows-media-player':  return <WindowsMediaPlayerApp />
    case 'paint':                 return <PaintApp />
    case 'cmd':                   return <CommandPromptApp />
    case 'kiro':                  return <KiroApp />
    case 'clippy-game':
      return <PlaceholderApp icon="/icons/clippy.png" title="Clippy's Quiz Challenge" description="Coming soon — quiz game powered by Clippy AI." />
    default:
      return <PlaceholderApp icon="/icons/my-computer.png" title="Unknown Application" description="This app hasn't been built yet." />
  }
}
