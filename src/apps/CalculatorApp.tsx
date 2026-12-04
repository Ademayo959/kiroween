import { useCallback, useEffect, useState } from 'react'
import { useWindowStore } from '../store/windowStore'

type Op = '+' | '-' | '×' | '÷'
type Menu = 'View' | 'Edit' | 'Help' | null
const clean = (value: number) => Number.isFinite(value) ? Number(value.toPrecision(12)).toString() : 'Error'

export default function CalculatorApp() {
  const [display, setDisplay] = useState('0')
  const [stored, setStored] = useState<number | null>(null)
  const [op, setOp] = useState<Op | null>(null)
  const [replaceDisplay, setReplaceDisplay] = useState(false)
  const [memory, setMemory] = useState<number | null>(null)
  const [scientific, setScientific] = useState(false)
  const [menu, setMenu] = useState<Menu>(null)
  const [about, setAbout] = useState(false)
  const [copied, setCopied] = useState(false)
  const calculatorWindow = useWindowStore((state) => state.windows.find((window) => window.appId === 'calculator'))
  const topZIndex = useWindowStore((state) => state.topZIndex)
  const isActive = !!calculatorWindow && !calculatorWindow.isMinimized && calculatorWindow.zIndex === topZIndex

  const current = () => Number(display)
  const inputDigit = useCallback((digit: string) => {
    setDisplay((old) => replaceDisplay || old === '0' || old === 'Error' ? digit : old.length < 16 ? old + digit : old)
    setReplaceDisplay(false)
  }, [replaceDisplay])
  const inputDot = useCallback(() => {
    if (replaceDisplay || display === 'Error') setDisplay('0.')
    else if (!display.includes('.')) setDisplay((d) => d + '.')
    setReplaceDisplay(false)
  }, [display, replaceDisplay])
  const clearEntry = () => { setDisplay('0'); setReplaceDisplay(true) }
  const clearAll = () => { setDisplay('0'); setStored(null); setOp(null); setReplaceDisplay(false) }

  const calculate = (left: number, right: number, operator: Op): number => {
    if (operator === '+') return left + right
    if (operator === '-') return left - right
    if (operator === '×') return left * right
    return right === 0 ? Number.NaN : left / right
  }
  const chooseOp = (next: Op) => {
    const value = current()
    if (op && stored !== null && !replaceDisplay) {
      const result = calculate(stored, value, op)
      setDisplay(clean(result)); setStored(result); setOp(next)
    } else { setStored(value); setOp(next) }
    setReplaceDisplay(true)
  }
  const equals = () => {
    if (op === null || stored === null) return
    const result = calculate(stored, current(), op)
    setDisplay(clean(result)); setStored(null); setOp(null); setReplaceDisplay(true)
  }
  const unary = (fn: (n: number) => number) => { setDisplay(clean(fn(current()))); setReplaceDisplay(true) }
  const backspace = () => {
    if (replaceDisplay || display === 'Error') return
    setDisplay((d) => d.length <= 1 || (d.length === 2 && d.startsWith('-')) ? '0' : d.slice(0, -1))
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isActive || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (/^[0-9]$/.test(event.key)) inputDigit(event.key)
      else if (event.key === '.') inputDot()
      else if (event.key === '+') chooseOp('+')
      else if (event.key === '-') chooseOp('-')
      else if (event.key === '*') chooseOp('×')
      else if (event.key === '/') { event.preventDefault(); chooseOp('÷') }
      else if (event.key === 'Enter' || event.key === '=') { event.preventDefault(); equals() }
      else if (event.key === 'Backspace') { event.preventDefault(); backspace() }
      else if (event.key === 'Escape') clearAll()
      else if (event.key === '%') unary((n) => n / 100)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isActive])

  const button = (label: string, action: () => void, variant: 'number' | 'function' | 'operator' | 'equals' = 'number', disabled = false) => <button key={label} type="button" onClick={action} disabled={disabled} className="calc-button" style={{
    background: variant === 'equals' ? 'linear-gradient(#FFE49A,#E8A83B)' : variant === 'number' ? 'linear-gradient(#fff,#E7E5DB)' : variant === 'operator' ? 'linear-gradient(#F7F5EB,#DCD9CC)' : 'linear-gradient(#F5F3E9,#D2D0C4)',
    color: '#111', fontWeight: variant === 'number' ? 700 : 400,
  }}>{label}</button>

  const memoryButtons = [
    button('MC', () => setMemory(null), 'function', memory === null),
    button('MR', () => { if (memory !== null) { setDisplay(clean(memory)); setReplaceDisplay(true) } }, 'function', memory === null),
    button('MS', () => setMemory(current()), 'function'),
    button('M+', () => setMemory((memory ?? 0) + current()), 'function'),
    button('M−', () => setMemory((memory ?? 0) - current()), 'function'),
  ]

  const menuContent: Record<Exclude<Menu, null>, { label: string; action: () => void }[]> = {
    View: [
      { label: `${scientific ? '●' : '○'} Standard`, action: () => setScientific(false) },
      { label: `${scientific ? '○' : '●'} Scientific`, action: () => setScientific(true) },
    ],
    Edit: [
      { label: 'Copy', action: () => { void navigator.clipboard?.writeText(display).then(() => setCopied(true)).catch(() => setCopied(false)) } },
      { label: 'Paste', action: () => { void navigator.clipboard?.readText().then((text) => { const n = Number(text); if (Number.isFinite(n)) { setDisplay(clean(n)); setReplaceDisplay(true) } }).catch(() => {}) } },
    ],
    Help: [{ label: 'About Calculator', action: () => setAbout(true) }],
  }

  return <div className="relative flex flex-col h-full min-h-0" style={{ background: '#ECE9D8', padding: 5, fontFamily: 'Tahoma, sans-serif' }}>
    <div className="relative flex items-center h-[21px] gap-1 px-1 border-b border-[#AAA79D] shrink-0">
      {(['View', 'Edit', 'Help'] as const).map((item) => <div className="relative h-full" key={item}>
        <button onClick={() => setMenu(menu === item ? null : item)} className={`h-full px-2 text-[11px] ${menu === item ? 'bg-[#316AC5] text-white' : 'hover:bg-[#D7D4CA]'}`}>{item}</button>
        {menu === item && <div className="absolute z-20 top-full left-0 min-w-[145px] py-1" style={{ background: '#F4F2EA', border: '1px solid #777', boxShadow: '2px 2px 4px #0005' }}>
          {menuContent[item].map((entry) => <button key={entry.label} onClick={() => { entry.action(); setMenu(null) }} className="block w-full px-3 py-1 text-left text-[11px] hover:bg-[#316AC5] hover:text-white">{entry.label}</button>)}
        </div>}
      </div>)}
      <span className="ml-auto text-[10px] text-[#555]">{scientific ? 'Scientific' : 'Standard'}</span>
    </div>

    <div className="mt-2 mb-2 px-2 flex items-center justify-between text-[10px] text-[#555] h-3 shrink-0">
      <span>{memory !== null ? 'M' : ''}</span><span>{op ? ` ${stored} ${op}` : ''}</span>
    </div>
    <div aria-live="polite" className="mb-2 flex items-end justify-end px-2 py-1 font-mono text-[22px] shrink-0" style={{ background: '#fff', border: '2px inset #A6A49C', minHeight: 40, letterSpacing: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
      {display.length > 14 && Number.isFinite(Number(display)) ? Number(display).toExponential(7) : display}
    </div>

    {scientific && <div className="grid grid-cols-5 gap-[3px] mb-[3px] shrink-0">
      {button('π', () => { setDisplay(Math.PI.toString()); setReplaceDisplay(true) }, 'function')}
      {button('sin', () => unary((n) => Math.sin(n * Math.PI / 180)), 'function')}
      {button('cos', () => unary((n) => Math.cos(n * Math.PI / 180)), 'function')}
      {button('tan', () => unary((n) => Math.tan(n * Math.PI / 180)), 'function')}
      {button('log', () => unary((n) => Math.log10(n)), 'function')}
    </div>}

    <div className={`grid grid-cols-5 gap-[3px] ${scientific ? 'overflow-y-auto' : ''}`}>
      {memoryButtons}
      {button('←', backspace, 'function')}
      {button('CE', clearEntry, 'function')}
      {button('C', clearAll, 'function')}
      {button('±', () => unary((n) => -n), 'function')}
      {button('√', () => unary((n) => n < 0 ? Number.NaN : Math.sqrt(n)), 'function')}
      {button('7', () => inputDigit('7'))}{button('8', () => inputDigit('8'))}{button('9', () => inputDigit('9'))}
      {button('÷', () => chooseOp('÷'), 'operator')}{button('%', () => unary((n) => n / 100), 'function')}
      {button('4', () => inputDigit('4'))}{button('5', () => inputDigit('5'))}{button('6', () => inputDigit('6'))}
      {button('×', () => chooseOp('×'), 'operator')}{button('1/x', () => unary((n) => 1 / n), 'function')}
      {button('1', () => inputDigit('1'))}{button('2', () => inputDigit('2'))}{button('3', () => inputDigit('3'))}
      {button('−', () => chooseOp('-'), 'operator')}<div className="row-span-2">{button('=', equals, 'equals')}</div>
      <div className="col-span-2">{button('0', () => inputDigit('0'))}</div>
      {button('.', inputDot)}{button('+', () => chooseOp('+'), 'operator')}
    </div>

    <div className="mt-auto pt-1 flex items-center justify-between text-[10px] text-[#555]">
      <span>{copied ? 'Copied' : 'Ready'}</span><span>Degrees</span>
    </div>
    {about && <div className="absolute inset-0 z-30 grid place-items-center bg-black/25"><div className="w-[210px] p-3 text-[11px]" style={{ background: '#ECE9D8', border: '1px solid #0A246A', boxShadow: '2px 3px 8px #0008' }}>
      <div className="font-bold text-[#0A246A] mb-2">About Calculator</div><div className="flex items-center gap-2"><img src="/icons/calculator.png" width={32} height={32} alt="" /><span>Calculator<br />Re:OS · Windows XP</span></div><div className="mt-3 text-right"><button onClick={() => setAbout(false)} className="px-4 py-1" style={{ background: 'linear-gradient(#fff,#d4d0c8)', border: '1px solid #777' }}>OK</button></div>
    </div></div>}
    <style>{`.calc-button{width:100%;height:30px;border:1px solid #85847d;border-radius:2px;box-shadow:inset 1px 1px #fff,0 1px 1px #0002;font:12px Tahoma,sans-serif;cursor:pointer}.calc-button:hover:not(:disabled){border-color:#316ac5;background:linear-gradient(#fff,#dce8f7)!important}.calc-button:active:not(:disabled){box-shadow:inset 1px 1px 2px #777;background:#d5d2c8!important}.calc-button:disabled{color:#999;box-shadow:inset 1px 1px #eee;cursor:default}`}</style>
  </div>
}
