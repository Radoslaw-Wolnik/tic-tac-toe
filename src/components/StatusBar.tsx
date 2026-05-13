import { useMemo } from 'react'
import { useTicTacToe } from '../game/useTicTacToe'

export function StatusBar() {
  const { status, winner, aiRecommendedMove, startingPlayer, setStartingPlayer, reset, graph } = useTicTacToe()

  const title =
    status === 'playing'
      ? 'Game in progress'
      : status === 'draw'
        ? 'Draw'
        : winner === 'X'
          ? 'Human wins'
          : 'AI wins'

  const subtitle =
    status === 'playing'
      ? `Best move for current turn: ${aiRecommendedMove === null ? 'none' : `cell ${aiRecommendedMove + 1}`}`
      : 'Use reset to start a new game.'

  const prunedNodeCount = useMemo(() => {
    let pruned = 0
    for (const node of graph.nodes.values()) {
      if (node.pruningCutoff) pruned++
    }
    return pruned
  }, [graph])

  return (
    <div className="glass-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.28em] text-slate-400">Status</p>
        <h1 className="mt-1 text-3xl font-semibold text-white">Tic-Tac-Toe DAG Explorer</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{subtitle}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <div className="label-chip">{graph.nodes.size.toLocaleString()} unique states</div>
          <div className="label-chip text-rose-300/80">{prunedNodeCount.toLocaleString()} α-β cutoffs</div>
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 sm:items-end">
        <div className="label-chip text-slate-100">{title}</div>

        <div className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950/60 p-1">
          <button
            type="button"
            onClick={() => setStartingPlayer('X')}
            className={[
              'rounded-full px-4 py-2 text-sm font-semibold transition',
              startingPlayer === 'X' ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-slate-200',
            ].join(' ')}
          >
            Human first
          </button>
          <button
            type="button"
            onClick={() => setStartingPlayer('O')}
            className={[
              'rounded-full px-4 py-2 text-sm font-semibold transition',
              startingPlayer === 'O' ? 'bg-fuchsia-500/20 text-fuchsia-200' : 'text-slate-400 hover:text-slate-200',
            ].join(' ')}
          >
            AI first
          </button>
        </div>

        <button
          type="button"
          onClick={() => reset(startingPlayer)}
          className="rounded-full border border-sky-400/60 bg-sky-500/10 px-5 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/20 hover:text-white"
        >
          Reset board
        </button>
      </div>
    </div>
  )
}
