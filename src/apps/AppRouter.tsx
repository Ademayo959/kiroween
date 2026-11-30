import type { AppId } from '../store/windowStore'
import NotepadApp from './NotepadApp'
import CalculatorApp from './CalculatorApp'
import FileExplorerApp from './FileExplorerApp'
import InternetExplorerApp from './InternetExplorerApp'
import PlaceholderApp from './PlaceholderApp'

export default function AppRouter({ appId }: { appId: AppId }) {
  switch (appId) {
    case 'notepad':
      return <NotepadApp />
    case 'calculator':
      return <CalculatorApp />
    case 'file-explorer':
      return <FileExplorerApp root="my-computer" />
    case 'my-documents':
      return <FileExplorerApp root="my-docs" />
    case 'my-computer':
      return <FileExplorerApp root="my-computer" />
    case 'recycle-bin':
      return <FileExplorerApp root="recycle-bin" />
    case 'internet-explorer':
      return <InternetExplorerApp />
    case 'clippy':
      return (
        <PlaceholderApp
          icon="📎"
          title="Clippy"
          description="Your AI-powered assistant. API key required — coming soon."
        />
      )
    default:
      return (
        <PlaceholderApp
          icon="❓"
          title="Unknown Application"
          description="This app hasn't been built yet."
        />
      )
  }
}
