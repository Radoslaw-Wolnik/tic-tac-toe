import { useEffect, useMemo, useState } from 'react'
import { runMcts, type MctsResult } from '../../mcts/mcts'
import { useTicTacToe } from '../../game/useTicTacToe'

const SIMULATIONS = 3000

function Bar({ value, max, colour }: { value: number; max: number; colour: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
      <div
        className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, background: colour }}
      />
    </div>
  )
}

export function MctsPanel() {
  const { board, turn, status } = useTicTacToe()
  const [results, setResults] = useState<MctsResult[]>([])
  const [running, setRunning] = useState(false)
  const [simCount, setSimCount] = useState(SIMULATIONS)

  const boardKey = board.map((c) => c ?? '-').join('')

  useEffect(() => {
    if (status !== 'playing') { setResults([]); return }
    setRunning(true)
    // Run in a microtask so the UI can update first
    const id = setTimeout(() => {
      const r = runMcts(board, turn, simCount)
      setResults(r)
      setRunning(false)
    }, 10)
    return () => clearTimeout(id)
  }, [boardKey, turn, status, simCount])

  const maxVisits = useMemo(() => Math.max(...results.map((r) => r.visits), 1), [results])

  if (status !== 'playing' && results.length === 0) {
    return (
      <div className="soft-panel p-5">
        <p className="text-xs uppercase tracking-[0.25em] text-slate-500">MCTS comparison</p>
        <p className="mt-3 text-sm text-slate-400">Start a game to see Monte Carlo Tree Search estimates.</p>
      </div>
    )
  }

  return (
    <div className="soft-panel p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">MCTS comparison</p>
          <p className="mt-1 text-sm text-slate-300">
            {running ? 'Running simulations…' : `${simCount.toLocaleString()} simulations · turn: ${turn}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {([500, 1000, 3000, 6000] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSimCount(n)}
              className={[
                'rounded-full px-2.5 py-1 text-[11px] font-semibold transition',
                simCount === n
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-500 hover:text-slate-300',
              ].join(' ')}
            >
              {n >= 1000 ? `${n / 1000}k` : n}
            </button>
          ))}
        </div>
      </div>

      {running ? (
        <div className="flex items-center gap-3 py-4">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
          <span className="text-sm text-slate-400">Computing…</span>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((r) => {
            const pct = (r.winRate * 100).toFixed(1)
            const col = r.winRate > 0.55 ? '#34d399' : r.winRate < 0.35 ? '#f87171' : '#94a3b8'
            return (
              <div key={r.move} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">Cell {r.move + 1}</span>
                  <span className="tabular-nums" style={{ color: col }}>{pct}% win rate</span>
                  <span className="text-slate-500">{r.visits.toLocaleString()} visits</span>
                </div>
                <Bar value={r.visits} max={maxVisits} colour={col} />
                <div className="flex gap-3 text-[10px] text-slate-500 tabular-nums">
                  <span>W {r.wins}</span>
                  <span>D {r.draws}</span>
                  <span>L {r.losses}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <p className="mt-4 text-[10px] leading-5 text-slate-600">
        MCTS uses random playouts (no perfect play). Higher simulations = more accurate estimates.
        Compare with the minimax score above to see where they agree or diverge.
      </p>
    </div>
  )
}
