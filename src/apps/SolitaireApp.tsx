import { useCallback, useMemo, useState } from 'react'

type Suit = '♠' | '♥' | '♦' | '♣'
type Value = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
type Card = { suit: Suit; value: Value; faceUp: boolean; id: string }
type GameState = { tableau: Card[][]; stock: Card[]; waste: Card[]; foundations: Card[][] }
type Selection = { source: 'waste' | 'tableau'; column?: number; cards: Card[] } | null

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const VALUES: Value[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const ORDER: Record<Value, number> = { A: 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, J: 11, Q: 12, K: 13 }
const red = (card: Card) => card.suit === '♥' || card.suit === '♦'

function deal(): GameState {
  const deck = SUITS.flatMap((suit) => VALUES.map((value) => ({ suit, value, faceUp: false, id: `${value}${suit}` })))
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]] }
  let n = 0
  const tableau = Array.from({ length: 7 }, (_, col) => Array.from({ length: col + 1 }, (_, row) => ({ ...deck[n++], faceUp: row === col })))
  return { tableau, stock: deck.slice(n), waste: [], foundations: [[], [], [], []] }
}

function CardView({ card, selected, onClick, onDoubleClick }: { card?: Card; selected?: boolean; onClick?: () => void; onDoubleClick?: () => void }) {
  const frame: React.CSSProperties = { width: 54, height: 74, borderRadius: 4, cursor: 'pointer', boxShadow: selected ? '0 0 0 2px #FFE600, 1px 2px 3px #003800' : '1px 2px 3px #003800', flexShrink: 0 }
  if (!card) return <div onClick={onClick} className="flex items-center justify-center" style={{ ...frame, background: 'rgba(0,65,0,.16)', border: '2px solid rgba(225,255,225,.42)', color: 'rgba(255,255,255,.42)', fontSize: 22 }}>{' '}</div>
  if (!card.faceUp) return <div onClick={onClick} style={{ ...frame, border: '2px solid #E8E3D5', padding: 3, background: 'repeating-linear-gradient(45deg,#245BB4,#245BB4 3px,#fff 3px,#fff 4px,#245BB4 4px,#245BB4 7px)' }}><div style={{ width: '100%', height: '100%', border: '1px solid #173E86', borderRadius: 2 }} /></div>
  const color = red(card) ? '#C40000' : '#111'
  return <div onClick={onClick} onDoubleClick={onDoubleClick} style={{ ...frame, position: 'relative', background: '#fff', border: '1px solid #d5d5d5', color, padding: 3, userSelect: 'none' }}>
    <div style={{ fontSize: 11, fontWeight: 700, lineHeight: 1 }}>{card.value}<br />{card.suit}</div>
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 24 }}>{card.suit}</div>
    <div style={{ position: 'absolute', bottom: 3, right: 3, fontSize: 11, fontWeight: 700, lineHeight: 1, transform: 'rotate(180deg)' }}>{card.value}<br />{card.suit}</div>
  </div>
}

export default function SolitaireApp() {
  const [game, setGame] = useState(deal)
  const [selected, setSelected] = useState<Selection>(null)
  const [score, setScore] = useState(0)
  const [moves, setMoves] = useState(0)
  const [coach, setCoach] = useState(false)
  const [message, setMessage] = useState('Hi! I can give you hints while you play. Click “Hint” when you get stuck!')
  const won = game.foundations.every((pile) => pile.length === 13)

  const newGame = useCallback(() => { setGame(deal()); setSelected(null); setScore(0); setMoves(0); setMessage('Fresh deal! Turn over a card from the stock to begin.') }, [])
  const say = (line: string) => { if (coach) setMessage(line) }

  const canTableau = (card: Card, pile: Card[]) => pile.length === 0 ? card.value === 'K' : pile[pile.length - 1].faceUp && red(card) !== red(pile[pile.length - 1]) && ORDER[card.value] === ORDER[pile[pile.length - 1].value] - 1
  const canFoundation = (card: Card, pile: Card[]) => pile.length === 0 ? card.value === 'A' : pile[pile.length - 1].suit === card.suit && ORDER[card.value] === ORDER[pile[pile.length - 1].value] + 1

  const moveToTableau = (column: number) => {
    if (!selected) return false
    const destination = game.tableau[column]
    if (selected.source === 'tableau' && selected.column === column) return false
    if (!canTableau(selected.cards[0], destination)) return false
    setGame((old) => {
      const next = { ...old, tableau: old.tableau.map((pile) => [...pile]), waste: [...old.waste] }
      if (selected.source === 'waste') next.waste.pop()
      else {
        const from = selected.column!
        next.tableau[from].splice(-selected.cards.length)
        if (next.tableau[from].length) next.tableau[from][next.tableau[from].length - 1] = { ...next.tableau[from][next.tableau[from].length - 1], faceUp: true }
      }
      next.tableau[column] = [...next.tableau[column], ...selected.cards]
      return next
    })
    setScore((x) => x + 5); setMoves((x) => x + 1); setSelected(null); say('Nice move! You can build down in alternating colors.'); return true
  }

  const moveToFoundation = (index: number, card: Card, source: 'waste' | 'tableau', column?: number) => {
    if (!canFoundation(card, game.foundations[index])) return false
    setGame((old) => {
      const next = { ...old, tableau: old.tableau.map((pile) => [...pile]), waste: [...old.waste], foundations: old.foundations.map((pile) => [...pile]) }
      if (source === 'waste') next.waste.pop()
      else { next.tableau[column!].pop(); const pile = next.tableau[column!]; if (pile.length) pile[pile.length - 1] = { ...pile[pile.length - 1], faceUp: true } }
      next.foundations[index].push(card)
      return next
    })
    setScore((x) => x + 10); setMoves((x) => x + 1); setSelected(null); say(`${card.value}${card.suit} is home! Build each suit from Ace to King.`); return true
  }

  const tapTableau = (column: number, cardIndex?: number) => {
    const pile = game.tableau[column]
    if (cardIndex === undefined || !pile.length) { if (moveToTableau(column)) return; if (selected) setSelected(null); return }
    const card = pile[cardIndex]
    if (!card.faceUp) {
      if (cardIndex === pile.length - 1) { setGame((old) => { const tableau = old.tableau.map((p) => [...p]); tableau[column][cardIndex] = { ...card, faceUp: true }; return { ...old, tableau } }); setMoves((x) => x + 1); say('A hidden card is revealed!'); }
      return
    }
    if (selected && moveToTableau(column)) return
    setSelected({ source: 'tableau', column, cards: pile.slice(cardIndex) })
  }

  const hint = () => {
    const waste = game.waste.at(-1)
    if (waste && game.foundations.some((pile) => canFoundation(waste, pile))) { setMessage(`Move the ${waste.value} of ${waste.suit} to its foundation.`); return }
    if (waste && game.tableau.some((pile) => canTableau(waste, pile))) { setMessage(`The ${waste.value} of ${waste.suit} can go onto a tableau column.`); return }
    for (let c = 0; c < game.tableau.length; c++) {
      const card = game.tableau[c].at(-1)
      if (card?.faceUp && game.foundations.some((pile) => canFoundation(card, pile))) { setMessage(`Move the ${card.value} of ${card.suit} from column ${c + 1} to a foundation.`); return }
    }
    if (game.stock.length || game.waste.length) { setMessage('No obvious move on the table. Turn over the next stock card.'); return }
    setMessage('No easy move showing. Try uncovering a face-down card or making room for a King.')
  }

  const hintText = useMemo(() => coach ? message : '', [coach, message])

  return <div className="h-full flex flex-col text-[12px]" style={{ background: '#087A25', fontFamily: 'Tahoma, sans-serif' }}>
    <div className="h-7 shrink-0 flex items-center gap-2 px-2" style={{ background: '#ECE9D8', borderBottom: '1px solid #aca99e' }}>
      <button onClick={newGame} className="px-2 py-1 hover:bg-[#316AC5] hover:text-white">New Game</button>
      <button onClick={() => { setCoach((v) => !v); setMessage('Hi! I can give you hints while you play. Click “Hint” when you get stuck!') }} className="px-2 py-1 hover:bg-[#316AC5] hover:text-white">{coach ? 'Hide Clippy' : 'Play with Clippy'}</button>
      {coach && <button onClick={hint} className="px-2 py-1 hover:bg-[#316AC5] hover:text-white">Hint</button>}
      <span className="ml-auto pr-2">Score: <b>{score}</b>　 Moves: <b>{moves}</b></span>
    </div>
    <div className="flex-1 min-h-0 overflow-auto p-3">
      <div className="flex justify-between gap-2 mb-4 min-w-[430px]">
        <div className="flex gap-2">
          <div onClick={() => { if (game.stock.length) { const card = game.stock.at(-1)!; setGame((old) => ({ ...old, stock: old.stock.slice(0, -1), waste: [...old.waste, { ...card, faceUp: true }] })); setSelected(null); setMoves((x) => x + 1) } else if (game.waste.length) { setGame((old) => ({ ...old, stock: [...old.waste].reverse().map((card) => ({ ...card, faceUp: false })), waste: [] })); setSelected(null) } else say('Stock is empty. Start a new game!') }}>
            {game.stock.length ? <CardView card={{ ...game.stock.at(-1)!, faceUp: false }} /> : <CardView onClick={() => {}} />}
          </div>
          <CardView card={game.waste.at(-1)} selected={selected?.source === 'waste'} onClick={() => { const card = game.waste.at(-1); if (!card) return; setSelected({ source: 'waste', cards: [card] }) }} onDoubleClick={() => { const card = game.waste.at(-1); if (card) { const f = game.foundations.findIndex((pile) => canFoundation(card, pile)); if (f >= 0) moveToFoundation(f, card, 'waste') } }} />
        </div>
        <div className="flex gap-2">{game.foundations.map((pile, i) => <div key={i} onClick={() => { const card = selected?.cards[0]; if (selected && selected.cards.length === 1 && card && moveToFoundation(i, card, selected.source, selected.column)) return; if (!selected) { const top = game.waste.at(-1); if (top) moveToFoundation(i, top, 'waste') } }}><CardView card={pile.at(-1)} /></div>)}</div>
      </div>
      <div className="flex gap-2 min-w-[430px] items-start">{game.tableau.map((pile, column) => <div key={column} className="relative flex-1 min-w-[54px]" style={{ minHeight: 76 + Math.max(0, pile.length - 1) * 19 }} onClick={() => !pile.length && tapTableau(column)}>
        {!pile.length && <CardView />}
        {pile.map((card, index) => <div key={card.id} className="absolute left-0" style={{ top: index * (card.faceUp ? 20 : 13), zIndex: index }}><CardView card={card} selected={selected?.source === 'tableau' && selected.column === column && index >= pile.length - selected.cards.length} onClick={() => tapTableau(column, index)} onDoubleClick={() => { if (index === pile.length - 1 && card.faceUp) { const f = game.foundations.findIndex((foundation) => canFoundation(card, foundation)); if (f >= 0) moveToFoundation(f, card, 'tableau', column) } }} /></div>)}
      </div>)}</div>
      {coach && <div className="mt-4 flex items-start gap-2 rounded p-2 max-w-[420px]" style={{ background: '#FFFBE6', border: '1px solid #D1C895', color: '#18376F' }}><img src="/icons/clippy.png" alt="Clippy" className="w-10 h-10 object-contain" /><div><b>Clippy says:</b><div className="mt-1">{hintText}</div></div></div>}
      {won && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50"><div className="rounded p-6 text-center" style={{ background: '#ECE9D8', border: '2px solid #0A246A' }}><b className="text-lg">You win!</b><p className="my-3">Great game! Final score: {score}</p><button onClick={newGame} className="px-5 py-2 border border-gray-500 bg-white">Play again</button></div></div>}
    </div>
  </div>
}
