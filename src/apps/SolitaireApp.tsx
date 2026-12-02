import { useState, useCallback } from 'react'

type Suit = '♠' | '♥' | '♦' | '♣'
type Value = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'

interface Card {
  suit: Suit
  value: Value
  faceUp: boolean
  id: string
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const VALUES: Value[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RED_SUITS: Suit[] = ['♥', '♦']
const VALUE_ORDER: Record<Value, number> = { A: 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, J: 11, Q: 12, K: 13 }

function createDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const value of VALUES) {
      deck.push({ suit, value, faceUp: false, id: `${value}${suit}` })
    }
  }
  return deck
}

function shuffle(deck: Card[]): Card[] {
  const d = [...deck]
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]]
  }
  return d
}

function dealCards() {
  const deck = shuffle(createDeck())
  const tableau: Card[][] = Array.from({ length: 7 }, () => [])
  let idx = 0
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = { ...deck[idx++], faceUp: row === col }
      tableau[col].push(card)
    }
  }
  const stock = deck.slice(idx).map((c) => ({ ...c, faceUp: false }))
  return { tableau, stock, waste: [] as Card[], foundations: [[], [], [], []] as Card[][] }
}

function CardView({ card, small, selected, onClick, onDoubleClick }: {
  card: Card; small?: boolean; selected?: boolean
  onClick?: () => void; onDoubleClick?: () => void
}) {
  const isRed = RED_SUITS.includes(card.suit)
  const w = small ? 36 : 52
  const h = small ? 50 : 72

  if (!card.faceUp) {
    return (
      <div
        onClick={onClick}
        style={{
          width: w, height: h, borderRadius: 3, cursor: 'pointer',
          background: 'linear-gradient(135deg, #1A50C0 25%, #2060D8 50%, #1A50C0 75%)',
          border: '1px solid #0A3090',
          boxShadow: selected ? '0 0 0 2px #FFFF00' : '1px 1px 2px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ width: '100%', height: '100%', borderRadius: 2, background: 'repeating-linear-gradient(45deg, #1860D0, #1860D0 2px, #1A50C0 2px, #1A50C0 6px)' }} />
      </div>
    )
  }

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      style={{
        width: w, height: h, borderRadius: 3, cursor: 'pointer',
        background: '#FFFFFF',
        border: `1px solid ${selected ? '#0000FF' : '#AAAAAA'}`,
        boxShadow: selected ? '0 0 0 2px #4080FF, 1px 1px 2px rgba(0,0,0,0.2)' : '1px 1px 2px rgba(0,0,0,0.2)',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: 2, userSelect: 'none',
        outline: selected ? '1px dashed #4080FF' : 'none',
      }}
    >
      <div style={{ fontSize: small ? 8 : 10, fontWeight: 'bold', color: isRed ? '#CC0000' : '#000000', lineHeight: 1 }}>
        <div>{card.value}</div>
        <div>{card.suit}</div>
      </div>
      <div style={{ fontSize: small ? 14 : 20, textAlign: 'center', color: isRed ? '#CC0000' : '#000000', lineHeight: 1 }}>
        {card.suit}
      </div>
      <div style={{ fontSize: small ? 8 : 10, fontWeight: 'bold', color: isRed ? '#CC0000' : '#000000', lineHeight: 1, alignSelf: 'flex-end', transform: 'rotate(180deg)' }}>
        <div>{card.value}</div>
        <div>{card.suit}</div>
      </div>
    </div>
  )
}

function EmptyPile({ label, onClick }: { label?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        width: 52, height: 72, borderRadius: 3, cursor: onClick ? 'pointer' : 'default',
        border: '2px dashed rgba(255,255,255,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'rgba(255,255,255,0.3)', fontSize: 10,
      }}
    >
      {label}
    </div>
  )
}

export default function SolitaireApp() {
  const [state, setState] = useState(dealCards)
  const [selected, setSelected] = useState<{ source: string; cards: Card[] } | null>(null)
  const [score, setScore] = useState(0)
  const [won, setWon] = useState(false)

  const isRed = (c: Card) => RED_SUITS.includes(c.suit)

  const canStackOnTableau = (card: Card, pile: Card[]): boolean => {
    if (pile.length === 0) return card.value === 'K'
    const top = pile[pile.length - 1]
    if (!top.faceUp) return false
    return isRed(card) !== isRed(top) && VALUE_ORDER[card.value] === VALUE_ORDER[top.value] - 1
  }

  const canStackOnFoundation = (card: Card, foundation: Card[]): boolean => {
    if (foundation.length === 0) return card.value === 'A'
    const top = foundation[foundation.length - 1]
    return card.suit === top.suit && VALUE_ORDER[card.value] === VALUE_ORDER[top.value] + 1
  }

  const checkWin = (foundations: Card[][]) => foundations.every((f) => f.length === 13)

  const drawFromStock = () => {
    setState((s) => {
      if (s.stock.length === 0) {
        return { ...s, stock: [...s.waste].reverse().map((c) => ({ ...c, faceUp: false })), waste: [] }
      }
      const [top, ...rest] = s.stock
      return { ...s, stock: rest, waste: [...s.waste, { ...top, faceUp: true }] }
    })
    setSelected(null)
  }

  const handleWasteClick = () => {
    const top = state.waste[state.waste.length - 1]
    if (!top) return
    if (selected?.source === 'waste') { setSelected(null); return }
    setSelected({ source: 'waste', cards: [top] })
  }

  const handleTableauClick = (colIdx: number, cardIdx: number) => {
    const col = state.tableau[colIdx]
    const card = col[cardIdx]
    if (!card.faceUp) return

    // If something selected, try to place it
    if (selected) {
      const canPlace = canStackOnTableau(selected.cards[0], col.slice(0, cardIdx + 1))
        || (cardIdx === col.length - 1 && canStackOnTableau(selected.cards[0], col))

      // Try dropping onto this column
      const targetPile = col
      if (canStackOnTableau(selected.cards[0], targetPile)) {
        setState((s) => {
          const newState = { ...s, tableau: s.tableau.map((c) => [...c]) }
          // Remove from source
          if (selected.source === 'waste') {
            newState.waste = s.waste.slice(0, -1)
          } else if (selected.source.startsWith('tableau-')) {
            const srcCol = parseInt(selected.source.split('-')[1])
            const srcIdx = s.tableau[srcCol].length - selected.cards.length
            newState.tableau[srcCol] = s.tableau[srcCol].slice(0, srcIdx)
            if (newState.tableau[srcCol].length > 0) {
              newState.tableau[srcCol][newState.tableau[srcCol].length - 1].faceUp = true
            }
          }
          newState.tableau[colIdx] = [...s.tableau[colIdx], ...selected.cards]
          return newState
        })
        setScore((sc) => sc + 5)
        setSelected(null)
        return
      }
      void canPlace
    }

    // Select cards from this position down
    const cards = col.slice(cardIdx)
    setSelected({ source: `tableau-${colIdx}`, cards })
  }

  const handleFoundationClick = (fIdx: number) => {
    if (!selected || selected.cards.length !== 1) return
    const card = selected.cards[0]
    if (!canStackOnFoundation(card, state.foundations[fIdx])) return

    setState((s) => {
      const newState = { ...s, foundations: s.foundations.map((f) => [...f]) }
      newState.foundations[fIdx] = [...s.foundations[fIdx], card]
      if (selected.source === 'waste') {
        newState.waste = s.waste.slice(0, -1)
      } else if (selected.source.startsWith('tableau-')) {
        const srcCol = parseInt(selected.source.split('-')[1])
        newState.tableau = s.tableau.map((c) => [...c])
        newState.tableau[srcCol] = s.tableau[srcCol].slice(0, -1)
        if (newState.tableau[srcCol].length > 0) {
          newState.tableau[srcCol][newState.tableau[srcCol].length - 1] = {
            ...newState.tableau[srcCol][newState.tableau[srcCol].length - 1],
            faceUp: true,
          }
        }
      }
      if (checkWin(newState.foundations)) setWon(true)
      return newState
    })
    setScore((sc) => sc + 10)
    setSelected(null)
  }

  const autoComplete = useCallback(() => {
    // Try to move top of each tableau to foundation
    setState((s) => {
      let changed = false
      const newState = {
        ...s,
        tableau: s.tableau.map((c) => [...c]),
        foundations: s.foundations.map((f) => [...f]),
      }
      for (let col = 0; col < 7; col++) {
        const pile = newState.tableau[col]
        if (pile.length === 0) continue
        const top = pile[pile.length - 1]
        if (!top.faceUp) continue
        for (let f = 0; f < 4; f++) {
          if (canStackOnFoundation(top, newState.foundations[f])) {
            newState.foundations[f] = [...newState.foundations[f], top]
            newState.tableau[col] = pile.slice(0, -1)
            if (newState.tableau[col].length > 0) {
              newState.tableau[col][newState.tableau[col].length - 1] = {
                ...newState.tableau[col][newState.tableau[col].length - 1],
                faceUp: true,
              }
            }
            changed = true
            break
          }
        }
      }
      if (checkWin(newState.foundations)) setWon(true)
      if (changed) setScore((sc) => sc + 10)
      return changed ? newState : s
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const newGame = () => { setState(dealCards()); setScore(0); setWon(false); setSelected(null) }

  return (
    <div className="flex flex-col h-full" style={{ background: '#008000', fontFamily: 'Tahoma, sans-serif' }}>

      {/* Menu bar */}
      <div className="flex items-center h-[20px] px-1 gap-3 flex-shrink-0"
        style={{ background: '#ECE9D8', borderBottom: '1px solid #C0BDB4' }}>
        {['Game', 'Help'].map((m) => (
          <button key={m} className="px-2 h-[20px] text-[11px] hover:bg-[#3160C8] hover:text-white">{m}</button>
        ))}
        <button onClick={newGame} className="px-2 h-[20px] text-[11px] hover:bg-[#3160C8] hover:text-white">New Game</button>
        <button onClick={autoComplete} className="px-2 h-[20px] text-[11px] hover:bg-[#3160C8] hover:text-white">Auto Complete</button>
        <div className="ml-auto text-[11px] pr-2">Score: <strong>{score}</strong></div>
      </div>

      {/* Win screen */}
      {won && (
        <div className="absolute inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="text-center p-8 rounded" style={{ background: '#ECE9D8', border: '2px solid #0A246A' }}>
            <div className="text-[20px] font-bold mb-2">🎉 You Win!</div>
            <div className="text-[13px] mb-4">Score: {score}</div>
            <button onClick={newGame} className="px-6 py-2 text-[12px]"
              style={{ background: 'linear-gradient(180deg, #FFFFFF, #D4D0C8)', border: '1px solid #808080' }}>
              Play Again
            </button>
          </div>
        </div>
      )}

      {/* Game area */}
      <div className="flex-1 p-3 overflow-auto">
        {/* Top row: stock, waste, foundations */}
        <div className="flex items-start gap-2 mb-4">
          {/* Stock */}
          <div onClick={drawFromStock} style={{ cursor: 'pointer' }}>
            {state.stock.length > 0
              ? <CardView card={{ ...state.stock[state.stock.length - 1], faceUp: false }} onClick={drawFromStock} />
              : <EmptyPile label="↺" onClick={drawFromStock} />}
          </div>

          {/* Waste */}
          <div>
            {state.waste.length > 0
              ? <CardView
                  card={state.waste[state.waste.length - 1]}
                  selected={selected?.source === 'waste'}
                  onClick={handleWasteClick}
                />
              : <EmptyPile />}
          </div>

          <div className="flex-1" />

          {/* Foundations */}
          {state.foundations.map((f, i) => (
            <div key={i} onClick={() => handleFoundationClick(i)} style={{ cursor: 'pointer' }}>
              {f.length > 0
                ? <CardView card={f[f.length - 1]} onClick={() => handleFoundationClick(i)} />
                : <EmptyPile label={SUITS[i]} onClick={() => handleFoundationClick(i)} />}
            </div>
          ))}
        </div>

        {/* Tableau */}
        <div className="flex gap-2 items-start">
          {state.tableau.map((col, colIdx) => (
            <div key={colIdx} style={{ position: 'relative', minHeight: 72, width: 52 }}>
              {col.length === 0
                ? <EmptyPile onClick={() => selected && handleTableauClick(colIdx, 0)} />
                : col.map((card, cardIdx) => (
                    <div
                      key={card.id}
                      style={{ position: cardIdx === 0 ? 'relative' : 'absolute', top: cardIdx === 0 ? 0 : cardIdx * 20, left: 0, zIndex: cardIdx }}
                    >
                      <CardView
                        card={card}
                        selected={selected?.source === `tableau-${colIdx}` && cardIdx >= col.length - selected.cards.length}
                        onClick={() => handleTableauClick(colIdx, cardIdx)}
                      />
                    </div>
                  ))
              }
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
