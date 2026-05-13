import { useEffect, useMemo, useState } from 'react'
import { runMcts, type MctsResult } from '../../mcts/mcts'
import { useTicTacToe } from '../../game/useTicTacToe'

const SIM_OPTIONS = [500, 1000, 3000, 6000] as const

export function MctsPanel() {
  const { board, turn, status } = useTicTacToe()
  const [results, setResults]   = useState<MctsResult[]>([])
  const [running, setRunning]   = useState(false)
  const [sims, setSims]         = useState(2000)

  const boardKey = board.map((c) => c ?? '-').join('')

  useEffect(() => {
    if (status !== 'playing') { setResults([]); return }
    setRunning(true)
    const id = setTimeout(() => {
      setResults(runMcts(board, turn, sims))
      setRunning(false)
    }, 10)
    return () => clearTimeout(id)
  }, [boardKey, turn, status, sims])

  const maxVisits = useMemo(() => Math.max(...results.map((r) => r.visits), 1), [results])

  if (status !== 'playing' && results.length === 0) {
    return (
      <p className="text-sm" style={{ color: '#a09080' }}>
        Start a game to see MCTS estimates.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: '#a09080' }}>
          {running ? 'Running…' : `${sims.toLocaleString()} simulations · ${turn} to move`}
        </p>
        <div className="flex gap-1">
          {SIM_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSims(n)}
              className="rounded px-2 py-0.5 text-[11px] font-semibold transition-colors"
              style={
                sims === n
                  ? { background: '#ede8e0', color: '#44403c' }
                  : { background: 'transparent', color: '#a09080' }
              }
            >
              {n >= 1000 ? `${n / 1000}k` : n}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {running ? (
        <div className="flex items-center gap-2 text-sm" style={{ color: '#a09080' }}>
          <span
            className="inline-block h-3 w-3 animate-spin rounded-full"
            style={{ border: '1.5px solid #c5bfb5', borderTopColor: 'transparent' }}
          />
          Computing…
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((r) => {
            const pct  = (r.winRate * 100).toFixed(1)
            const barW = maxVisits > 0 ? (r.visits / maxVisits) * 100 : 0
            const col  = r.winRate > 0.55 ? '#3d6b3d' : r.winRate < 0.35 ? '#7f3d3d' : '#6b5e4a'

            return (
              <div key={r.move}>
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="text-xs font-semibold" style={{ color: '#44403c' }}>
                    Cell {r.move + 1}
                  </span>
                  <span
                    className="text-xs tabular-nums font-medium"
                    style={{ color: col }}
                  >
                    {pct}%
                  </span>
                </div>

                {/* Track */}
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ background: '#ddd8cf' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${barW}%`, background: col }}
                  />
                </div>

                {/* Sub-stats */}
                <div
                  className="mt-1 flex gap-3 text-[10px] tabular-nums"
                  style={{ color: '#b0a898' }}
                >
                  <span>W {r.wins}</span>
                  <span>D {r.draws}</span>
                  <span>L {r.losses}</span>
                  <span className="ml-auto">{r.visits.toLocaleString()} visits</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Footer note */}
      <p className="text-[11px] leading-5" style={{ color: '#b0a898' }}>
        MCTS uses random playouts — not perfect play. Higher simulations = more accurate estimates.
        Compare win rates with the minimax scores in the DAG view.
      </p>
    </div>
  )
}
