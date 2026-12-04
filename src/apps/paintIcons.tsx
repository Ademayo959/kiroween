export type ToolName = 'pencil' | 'brush' | 'eraser' | 'fill' | 'line' | 'rect' | 'ellipse' | 'text'

/** 16x16 outlined tool glyphs in the style of the classic Paint toolbox. */
export function ToolGlyph({ name }: { name: ToolName }) {
  const svg = { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true } as const
  switch (name) {
    case 'pencil':
      return (
        <svg {...svg}>
          <path d="M2.5 13.5 L3.2 10.6 L10.8 3 L13 5.2 L5.4 12.8 Z" fill="#F7D84A" stroke="#6B4E00" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M2.5 13.5 L3.2 10.6 L5.4 12.8 Z" fill="#F1C79B" stroke="#6B4E00" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M10.8 3 L11.9 1.9 Q12.8 1.3 13.6 2.2 L14.2 2.8 Q14.8 3.6 14.1 4.1 L13 5.2 Z" fill="#E86A6A" stroke="#6B1E1E" strokeWidth="0.8" strokeLinejoin="round" />
          <path d="M2.5 13.5 L2.9 12.1 L3.9 13.1 Z" fill="#222222" />
        </svg>
      )
    case 'brush':
      return (
        <svg {...svg}>
          <path d="M7.4 9.2 L13.6 3" stroke="#7A4A1E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6.4 8.6 L7.9 10.1" stroke="#B9BFC9" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M2 14 C2 11 3.5 9.6 6 9.8 C7 10.9 6.9 12 6 13 C5 14 3.5 14.2 2 14 Z" fill="#2F66E0" stroke="#12327F" strokeWidth="0.7" />
        </svg>
      )
    case 'eraser':
      return (
        <svg {...svg}>
          <g transform="rotate(-40 8 8)">
            <rect x="2" y="5" width="12" height="6" rx="1" fill="#F2A3AE" stroke="#6D2F3A" strokeWidth="0.9" />
            <rect x="2" y="5" width="5" height="6" rx="1" fill="#FFFFFF" stroke="#6D2F3A" strokeWidth="0.9" />
          </g>
        </svg>
      )
    case 'fill':
      return (
        <svg {...svg}>
          <path d="M3 8.5 L8 3.5 L12.8 8.3 L8 13.1 Z" fill="#DADFE7" stroke="#2F3540" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M8 3.5 C6.4 1.6 4.2 2.4 4.3 4.6" fill="none" stroke="#2F3540" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M13.2 9.4 C14.4 11 14.6 12.4 13.4 13 C12.2 12.4 12.2 11 13.2 9.4 Z" fill="#1F5FE0" stroke="#0E2F80" strokeWidth="0.5" />
        </svg>
      )
    case 'line':
      return (
        <svg {...svg}>
          <path d="M2.5 13.5 L13.5 2.5" stroke="#000000" strokeWidth="1.5" strokeLinecap="square" />
        </svg>
      )
    case 'rect':
      return (
        <svg {...svg}>
          <rect x="2.5" y="4" width="11" height="8" fill="none" stroke="#000000" strokeWidth="1.3" />
        </svg>
      )
    case 'ellipse':
      return (
        <svg {...svg}>
          <ellipse cx="8" cy="8" rx="5.8" ry="4.2" fill="none" stroke="#000000" strokeWidth="1.3" />
        </svg>
      )
    case 'text':
      return (
        <svg {...svg}>
          <text x="8" y="13" textAnchor="middle" fontFamily="'Times New Roman', serif" fontWeight="bold" fontSize="14" fill="#000000">A</text>
        </svg>
      )
  }
}
