import type { AppId } from '../store/windowStore'
import NotepadApp from './NotepadApp'
import CalculatorApp from './CalculatorApp'
import FileExplorerApp from './FileExplorerApp'
import PlaceholderApp from './PlaceholderApp'

export default function AppRouter({ appId }: { appId: AppId }) {
  switch (appId) {
    case 'notepad':
      return <NotepadApp />
    case 'calculator':
      return <CalculatorApp />
    case 'file-explorer':
    case 'my-documents':
      return <FileExplorerApp />
    case 'internet-explorer':
      return (
        <PlaceholderApp
          icon="🌐"
          title="Internet Explorer"
          description="Browse the (resurrected) web. Coming soon."
        />
      )
    case 'my-computer':
      return (
        <PlaceholderApp
          icon="💻"
          title="My Computer"
          description="Browse your drives and files. Coming soon."
        />
      )
    case 'recycle-bin':
      return (
        <PlaceholderApp
          icon="🗑️"
          title="Recycle Bin"
          description="Deleted files end up here. Coming soon."
        />
      )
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
