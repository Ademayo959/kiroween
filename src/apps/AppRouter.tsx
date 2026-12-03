import type { AppId } from '../store/windowStore'
import NotepadApp from './NotepadApp'
import CalculatorApp from './CalculatorApp'
import FileExplorerApp from './FileExplorerApp'
import InternetExplorerApp from './InternetExplorerApp'
import ClippyApp from './ClippyApp'
import WinampApp from './WinampApp'
import SolitaireApp from './SolitaireApp'
import PlaceholderApp from './PlaceholderApp'
import CommandPromptApp from './CommandPromptApp'

export default function AppRouter({ appId }: { appId: AppId }) {
  switch (appId) {
    case 'notepad':        return <NotepadApp />
    case 'calculator':     return <CalculatorApp />
    case 'file-explorer':
    case 'my-documents':
    case 'my-computer':
    case 'recycle-bin':    return <FileExplorerApp />
    case 'internet-explorer': return <InternetExplorerApp />
    case 'clippy':         return <ClippyApp />
    case 'winamp':         return <WinampApp />
    case 'solitaire':      return <SolitaireApp />
    case 'cmd':            return <CommandPromptApp />
    default:
      return <PlaceholderApp icon="/icons/my-computer.png" title="Unknown Application" description="This app hasn't been built yet." />
  }
}
