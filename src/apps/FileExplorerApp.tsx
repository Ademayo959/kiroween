import { useState } from 'react'

interface FsItem {
  name: string
  type: 'folder' | 'file'
  iconSrc: string
  size?: string
  modified: string
  items?: FsItem[]
}

const FILE_TREE: Record<string, FsItem[]> = {
  'My Documents': [
    { name: 'My Music',    type: 'folder', iconSrc: '/icons/folder.svg', modified: '14/03/2024' },
    { name: 'My Pictures', type: 'folder', iconSrc: '/icons/folder.svg', modified: '12/03/2024' },
    { name: 'My Videos',   type: 'folder', iconSrc: '/icons/folder.svg', modified: '10/03/2024' },
    { name: 'notes.txt',          type: 'file', iconSrc: '/icons/notepad.svg',   size: '1 KB',   modified: '15/03/2024' },
    { name: 'resume.doc',         type: 'file', iconSrc: '/icons/notepad.svg',   size: '28 KB',  modified: '08/03/2024' },
    { name: 'budget.xls',         type: 'file', iconSrc: '/icons/notepad.svg',   size: '14 KB',  modified: '05/03/2024' },
    { name: 'report_final.pdf',   type: 'file', iconSrc: '/icons/notepad.svg',   size: '220 KB', modified: '01/03/2024' },
  ],
  'My Music': [
    { name: 'playlist.m3u',   type: 'file', iconSrc: '/icons/notepad.svg', size: '2 KB', modified: '14/03/2024' },
    { name: 'favourites.wpl', type: 'file', iconSrc: '/icons/notepad.svg', size: '4 KB', modified: '10/03/2024' },
  ],
  'My Pictures': [
    { name: 'bliss.jpg',      type: 'file', iconSrc: '/icons/notepad.svg', size: '1.2 MB', modified: '12/03/2024' },
    { name: 'screenshot.png', type: 'file', iconSrc: '/icons/notepad.svg', size: '340 KB', modified: '11/03/2024' },
  ],
  'My Videos': [],
}

const LEFT_PANEL = [
  { label: 'Desktop',           iconSrc: '/icons/my-computer.svg' },
  { label: 'My Documents',      iconSrc: '/icons/my-documents.svg' },
  { label: 'My Computer',       iconSrc: '/icons/my-computer.svg' },
  { label: 'My Network Places', iconSrc: '/icons/internet-explorer.svg' },
  { label: 'Recycle Bin',       iconSrc: '/icons/recycle-bin.svg' },
]

const TOOLBAR_BTNS = ['Back', 'Forward', 'Up', 'Search', 'Folders', 'Views']

export default function FileExplorerApp() {
  const [currentPath, setCurrentPath] = useState('My Documents')
  const [selected, setSelected] = useState<string | null>(null)
  const [view, setView] = useState<'icons' | 'list' | 'details'>('details')

  const items = FILE_TREE[currentPath] ?? []

  const handleDoubleClick = (item: FsItem) => {
    if (item.type === 'folder' && FILE_TREE[item.name] !== undefined) {
      setCurrentPath(item.name)
      setSelected(null)
    }
  }

  return (
    <div className="flex flex-col h-full text-[11px]" style={{ background: '#ECE9D8' }}>

      {/* Menu bar */}
      <div
        className="flex items-center h-[20px] border-b border-[#C0BDB4] px-1 gap-4 flex-shrink-0"
        style={{ background: '#ECE9D8' }}
      >
        {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
          <button
            key={m}
            className="px-1 hover:bg-[#3160C8] hover:text-white transition-colors"
          >
            {m}
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div
        className="flex items-center h-[28px] border-b border-[#C0BDB4] px-2 gap-1 flex-shrink-0"
        style={{ background: 'linear-gradient(180deg, #F5F4EA, #E4E2D6)' }}
      >
        {TOOLBAR_BTNS.map((btn) => (
          <button
            key={btn}
            className="flex items-center gap-1 px-2 h-[22px] text-[11px] rounded-sm hover:bg-[#D4D0C8] border border-transparent hover:border-[#808080] transition-colors"
          >
            {btn === 'Back'    && <span style={{fontSize:10}}>◀</span>}
            {btn === 'Forward' && <span style={{fontSize:10}}>▶</span>}
            {btn === 'Up'      && <span style={{fontSize:10}}>⬆</span>}
            {btn === 'Search'  && <img src="/icons/file-explorer.svg" alt="" width={14} height={14} />}
            {btn === 'Folders' && <img src="/icons/folder.svg" alt="" width={14} height={14} />}
            {btn === 'Views'   && <span style={{fontSize:10}}>☰</span>}
            <span>{btn}</span>
          </button>
        ))}

        {/* View switcher */}
        <div className="ml-auto flex gap-1">
          {(['icons', 'list', 'details'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="px-2 h-[22px] text-[10px] rounded-sm border transition-colors capitalize"
              style={{
                background: view === v ? '#C8D8F0' : 'transparent',
                borderColor: view === v ? '#5080C0' : 'transparent',
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Address bar */}
      <div
        className="flex items-center h-[22px] border-b border-[#C0BDB4] px-2 gap-2 flex-shrink-0"
        style={{ background: '#F5F4EA' }}
      >
        <span className="text-[11px] text-[#444]">Address</span>
        <div
          className="flex-1 flex items-center px-1 h-[16px] text-[11px]"
          style={{ background: '#FFFFFF', border: '1px inset #808080' }}
        >
          📁 C:\Documents and Settings\User\{currentPath}
        </div>
        <button className="px-2 h-[16px] text-[11px] border border-[#808080]"
          style={{ background: 'linear-gradient(180deg, #FFFFFF, #D4D0C8)' }}>
          Go
        </button>
      </div>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left panel */}
        <div
          className="w-[160px] border-r border-[#C0BDB4] flex flex-col flex-shrink-0 overflow-y-auto"
          style={{ background: '#ECE9D8' }}
        >
          <div
            className="px-2 py-1 text-[11px] font-bold"
            style={{
              background: 'linear-gradient(90deg, #2457BC, #3B6FCC)',
              color: 'white',
            }}
          >
            Folders
          </div>
          {LEFT_PANEL.map((item) => (
            <button
              key={item.label}
              className="flex items-center gap-2 px-2 py-1 text-left hover:bg-[#3160C8] hover:text-white transition-colors"
              onClick={() => {
                if (FILE_TREE[item.label]) {
                  setCurrentPath(item.label)
                  setSelected(null)
                }
              }}
            >
              <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
              <span className="text-[11px] truncate">{item.label}</span>
            </button>
          ))}

          {/* System tasks panel */}
          <div className="mt-3">
            <div
              className="px-2 py-1 text-[11px] font-bold"
              style={{
                background: 'linear-gradient(90deg, #2457BC, #3B6FCC)',
                color: 'white',
              }}
            >
              File and Folder Tasks
            </div>
            {['New Folder', 'Publish to Web', 'Share Folder'].map((t) => (
              <button
                key={t}
                className="block w-full text-left px-3 py-[3px] text-[11px] text-[#3160C8] hover:underline"
              >
                📌 {t}
              </button>
            ))}
          </div>
        </div>

        {/* File area */}
        <div className="flex-1 overflow-auto" style={{ background: '#FFFFFF' }}>
          {view === 'details' ? (
            <table className="w-full border-collapse">
              <thead>
                <tr style={{ background: '#ECE9D8', borderBottom: '1px solid #C0BDB4' }}>
                  {['Name', 'Size', 'Type', 'Date Modified'].map((h) => (
                    <th
                      key={h}
                      className="text-left px-2 py-1 text-[11px] font-bold border-r border-[#C0BDB4] cursor-pointer hover:bg-[#D4D0C8]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.name}
                    className="cursor-pointer"
                    style={{
                      background: selected === item.name ? '#3160C8' : 'transparent',
                      color: selected === item.name ? '#FFFFFF' : '#000000',
                    }}
                    onClick={() => setSelected(item.name)}
                    onDoubleClick={() => handleDoubleClick(item)}
                  >
                    <td className="px-2 py-[3px] flex items-center gap-2">
                      <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
                      <span>{item.name}</span>
                    </td>
                    <td className="px-2 py-[3px]">{item.size ?? ''}</td>
                    <td className="px-2 py-[3px]">
                      {item.type === 'folder' ? 'File Folder' : item.name.split('.').pop()?.toUpperCase() + ' File'}
                    </td>
                    <td className="px-2 py-[3px]">{item.modified}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-wrap gap-4 p-4">
              {items.map((item) => (
                <div
                  key={item.name}
                  className="flex flex-col items-center gap-1 w-[72px] p-1 cursor-pointer rounded"
                  style={{
                    background: selected === item.name ? '#3160C8' : 'transparent',
                    color: selected === item.name ? '#FFFFFF' : '#000000',
                  }}
                  onClick={() => setSelected(item.name)}
                  onDoubleClick={() => handleDoubleClick(item)}
                >
                  <img src={item.iconSrc} alt="" width={36} height={36} draggable={false} />
                  <span className="text-[11px] text-center leading-tight break-words max-w-[68px]">
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          {items.length === 0 && (
            <div className="flex items-center justify-center h-full text-[#888] text-[11px]">
              This folder is empty.
            </div>
          )}
        </div>
      </div>

      {/* Status bar */}
      <div
        className="flex items-center px-2 h-[18px] border-t border-[#C0BDB4] flex-shrink-0 text-[11px] text-[#444]"
        style={{ background: '#ECE9D8' }}
      >
        {selected
          ? `1 object(s) selected`
          : `${items.length} object(s)`}
      </div>
    </div>
  )
}
