import { useMemo } from 'react'
import { useTicTacToe } from '../game/useTicTacToe'
import { BoardCell } from './BoardCell'

export function Board() {
  const { board, playMove, aiRecommendedMove, turn, status, winner, human, ai } = useTicTacToe()

  const statusText = useMemo(() => {
    if (status === 'draw') return "It's a draw."
    if (status === 'won') return winner === human ? 'Human wins.' : 'AI wins.'
    return `Turn: ${turn}`
  }, [human, status, turn, winner])

  const recommendedLabel = aiRecommendedMove === null ? 'none' : `${aiRecommendedMove + 1}`

  return (
    <div className="glass-panel p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.28em] text-slate-400">Live board</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Play against perfect minimax</h2>
          <p className="mt-2 text-sm text-slate-400">{statusText}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="label-chip">Human {human} · AI {ai}</div>
          <div className="label-chip">Recommended: {recommendedLabel}</div>
        </div>
      </div>

      <div className="grid max-w-md grid-cols-3 gap-3">
        {board.map((value, index) => (
          <BoardCell
            key={index}
            value={value}
            index={index}
            isRecommended={aiRecommendedMove === index}
            onClick={() => playMove(index)}
          />
        ))}
      </div>
    </div>
  )
}
