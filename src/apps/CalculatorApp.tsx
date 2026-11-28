import { useState, useCallback } from 'react'

type CalcOp = '+' | '-' | '×' | '÷' | null

export default function CalculatorApp() {
  const [display, setDisplay] = useState('0')
  const [prev, setPrev] = useState<string | null>(null)
  const [op, setOp] = useState<CalcOp>(null)
  const [waitingForOperand, setWaitingForOperand] = useState(false)

  const inputDigit = useCallback(
    (digit: string) => {
      if (waitingForOperand) {
        setDisplay(digit)
        setWaitingForOperand(false)
      } else {
        setDisplay(display === '0' ? digit : display + digit)
      }
    },
    [display, waitingForOperand]
  )

  const inputDot = useCallback(() => {
    if (waitingForOperand) { setDisplay('0.'); setWaitingForOperand(false); return }
    if (!display.includes('.')) setDisplay(display + '.')
  }, [display, waitingForOperand])

  const handleOp = useCallback(
    (nextOp: CalcOp) => {
      const val = parseFloat(display)
      if (prev !== null && op && !waitingForOperand) {
        const prevVal = parseFloat(prev)
        let result = prevVal
        if (op === '+') result = prevVal + val
        if (op === '-') result = prevVal - val
        if (op === '×') result = prevVal * val
        if (op === '÷') result = val !== 0 ? prevVal / val : 0
        const str = parseFloat(result.toPrecision(10)).toString()
        setDisplay(str)
        setPrev(str)
      } else {
        setPrev(display)
      }
      setWaitingForOperand(true)
      setOp(nextOp)
    },
    [display, prev, op, waitingForOperand]
  )

  const handleEquals = useCallback(() => {
    if (op && prev !== null) {
      const val = parseFloat(display)
      const prevVal = parseFloat(prev)
      let result = prevVal
      if (op === '+') result = prevVal + val
      if (op === '-') result = prevVal - val
      if (op === '×') result = prevVal * val
      if (op === '÷') result = val !== 0 ? prevVal / val : 0
      setDisplay(parseFloat(result.toPrecision(10)).toString())
      setPrev(null)
      setOp(null)
      setWaitingForOperand(true)
    }
  }, [display, prev, op])

  const handleClear = useCallback(() => {
    setDisplay('0'); setPrev(null); setOp(null); setWaitingForOperand(false)
  }, [])

  const handlePlusMinus = useCallback(() => {
    setDisplay((parseFloat(display) * -1).toString())
  }, [display])

  const handlePercent = useCallback(() => {
    setDisplay((parseFloat(display) / 100).toString())
  }, [display])

  const handleBackspace = useCallback(() => {
    if (display.length > 1) setDisplay(display.slice(0, -1))
    else setDisplay('0')
  }, [display])

  const btn = (
    label: string,
    onClick: () => void,
    variant: 'digit' | 'op' | 'action' | 'equals' = 'digit'
  ) => {
    const bg = {
      digit: 'linear-gradient(180deg, #FFFFFF 0%, #E8E6DC 100%)',
      op: 'linear-gradient(180deg, #F5F3E8 0%, #D8D5C4 100%)',
      action: 'linear-gradient(180deg, #F0EEE2 0%, #CCCAB8 100%)',
      equals: 'linear-gradient(180deg, #F0A050 0%, #D07820 100%)',
    }[variant]

    return (
      <button
        onClick={onClick}
        className="flex items-center justify-center text-[13px] font-bold active:brightness-90 transition-all"
        style={{
          background: bg,
          border: '1px solid #808080',
          borderRadius: 2,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8), 0 1px 1px rgba(0,0,0,0.2)',
          color: variant === 'equals' ? '#FFFFFF' : '#000000',
          textShadow: variant === 'equals' ? '0 1px 1px rgba(0,0,0,0.3)' : 'none',
          height: 36,
          cursor: 'pointer',
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: '#ECE9D8', padding: 6 }}
    >
      {/* Menu bar */}
      <div
        className="flex items-center h-[18px] mb-1 text-[11px] gap-3 px-1"
        style={{ borderBottom: '1px solid #C0BDB4' }}
      >
        {['View', 'Edit', 'Help'].map((m) => (
          <span key={m} className="cursor-default hover:bg-[#3160C8] hover:text-white px-1">
            {m}
          </span>
        ))}
      </div>

      {/* Display */}
      <div
        className="mb-2 flex items-end justify-end px-2 py-1 font-mono text-[22px]"
        style={{
          background: '#FFFFFF',
          border: '2px inset #808080',
          minHeight: 42,
          letterSpacing: 1,
          overflowX: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {display.length > 12 ? parseFloat(display).toExponential(6) : display}
      </div>

      {/* Button grid */}
      <div className="grid grid-cols-5 gap-[3px] flex-1">
        {btn('MC', () => {}, 'action')}
        {btn('MR', () => {}, 'action')}
        {btn('MS', () => {}, 'action')}
        {btn('M+', () => {}, 'action')}
        {btn('←', handleBackspace, 'action')}

        {btn('CE', handleClear, 'action')}
        {btn('C', handleClear, 'action')}
        {btn('±', handlePlusMinus, 'action')}
        {btn('√', () => setDisplay(Math.sqrt(parseFloat(display)).toString()), 'action')}
        {btn('÷', () => handleOp('÷'), 'op')}

        {btn('7', () => inputDigit('7'))}
        {btn('8', () => inputDigit('8'))}
        {btn('9', () => inputDigit('9'))}
        {btn('%', handlePercent, 'action')}
        {btn('×', () => handleOp('×'), 'op')}

        {btn('4', () => inputDigit('4'))}
        {btn('5', () => inputDigit('5'))}
        {btn('6', () => inputDigit('6'))}
        {btn('1/x', () => setDisplay((1 / parseFloat(display)).toString()), 'action')}
        {btn('-', () => handleOp('-'), 'op')}

        {btn('1', () => inputDigit('1'))}
        {btn('2', () => inputDigit('2'))}
        {btn('3', () => inputDigit('3'))}

        {/* 0 spans 2 cols, = spans 2 rows — handled below */}
        <div />
        {btn('+', () => handleOp('+'), 'op')}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-5 gap-[3px] mt-[3px]">
        <div className="col-span-2">
          {btn('0', () => inputDigit('0'))}
        </div>
        <div>
          {btn('.', inputDot)}
        </div>
        <div className="col-span-2">
          {btn('=', handleEquals, 'equals')}
        </div>
      </div>
    </div>
  )
}
