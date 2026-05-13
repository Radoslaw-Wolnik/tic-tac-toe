import { useMemo } from 'react'
import { useTicTacToe } from '../game/useTicTacToe'
import { BoardCell } from './BoardCell'

export function Board() {
  const { board, playMove, aiRecommendedMove, turn, status, winner, human, ai, aiThinking } = useTicTacToe()

  const statusText = useMemo(() => {
    if (aiThinking.active) return 'AI is thinking…'
    if (status === 'draw') return "It's a draw."
    if (status === 'won') return winner === human ? 'You win!' : 'AI wins.'
    return turn === human ? 'Your turn' : "AI's turn"
  }, [human, status, turn, winner, aiThinking.active])

  const recommendedLabel = aiRecommendedMove === null ? 'none' : `cell ${aiRecommendedMove + 1}`

  return (
    <div className="glass-panel p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.28em] text-slate-400">Live board</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Play against perfect minimax</h2>
          <p className={[
            'mt-2 text-sm transition-colors',
            aiThinking.active ? 'text-amber-300' : 'text-slate-400',
          ].join(' ')}>
            {statusText}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="label-chip">Human {human} · AI {ai}</div>
          {!aiThinking.active && (
            <div className="label-chip">Best: {recommendedLabel}</div>
          )}
          {aiThinking.active && (
            <div className="label-chip border-amber-500/40 text-amber-200 animate-pulse">
              Thinking…
            </div>
          )}
        </div>
      </div>

      <div className="grid max-w-md grid-cols-3 gap-3">
        {board.map((value, index) => (
          <BoardCell
            key={index}
            value={value}
            index={index}
            isRecommended={aiRecommendedMove === index && !aiThinking.active}
            isConsidering={aiThinking.active && aiThinking.highlight === index}
            isThinking={aiThinking.active}
            onClick={() => playMove(index)}
          />
        ))}
      </div>
    </div>
  )
}
