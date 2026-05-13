import { useMemo } from 'react'
import { useTicTacToe } from '../game/useTicTacToe'
import { BoardCell } from './BoardCell'

// Simple SVG icons for undo and redo
function UndoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 3H9a4 4 0 0 1 0 8H6" />
      <path d="M5 1L2 3.5L5 6" />
    </svg>
  )
}

function RedoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3H5a4 4 0 0 0 0 8h3" />
      <path d="M9 1L12 3.5L9 6" />
    </svg>
  )
}

export function Board() {
  const {
    board, playMove, aiRecommendedMove,
    turn, status, winner, human, startingPlayer,
    setStartingPlayer, reset, aiThinking,
    canUndo, canRedo, undo, redo,
  } = useTicTacToe()

  const isOver = status !== 'playing'

  const statusText = useMemo(() => {
    if (aiThinking.active) return 'Thinking…'
    if (status === 'draw') return 'Draw'
    if (status === 'won') return winner === human ? 'You win' : 'AI wins'
    return turn === human ? 'Your move' : 'AI moving'
  }, [human, status, turn, winner, aiThinking.active])

  const statusColor = aiThinking.active ? '#b45309'
    : status === 'won' && winner === human ? '#3d6b3d'
    : status === 'won' ? '#7f3d3d'
    : status === 'draw' ? '#6b5e4a'
    : turn === human ? '#44537a'
    : '#78716c'

  return (
    <div className="panel flex w-full flex-col p-5 lg:w-[300px] lg:shrink-0">
      {/* Header */}
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
            Minimax · α-β pruning
          </p>
          <h1 className="mt-1 text-lg font-semibold text-stone-800">Tic-Tac-Toe</h1>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="icon-btn"
            onClick={undo}
            disabled={!canUndo}
            title="Undo last move (⌘Z)"
          >
            <UndoIcon />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={redo}
            disabled={!canRedo}
            title="Redo"
          >
            <RedoIcon />
          </button>
        </div>
      </div>

      {/* Status line */}
      <p
        className="mb-4 text-sm font-medium transition-colors"
        style={{ color: statusColor }}
      >
        {aiThinking.active && (
          <span
            className="mr-2 inline-block h-2 w-2 rounded-full"
            style={{ background: '#b45309', animation: 'pulse 0.9s ease-in-out infinite' }}
          />
        )}
        {statusText}
      </p>

      {/* Board — with end-game overlay */}
      <div className="relative">
        <div
          className={[
            'grid grid-cols-3 gap-2 transition-opacity duration-200',
            isOver ? 'opacity-30' : '',
          ].join(' ')}
        >
          {board.map((value, index) => (
            <BoardCell
              key={index}
              value={value}
              index={index}
              isRecommended={aiRecommendedMove === index && !aiThinking.active && !isOver}
              isConsidering={aiThinking.active && aiThinking.highlight === index}
              isThinking={aiThinking.active}
              onClick={() => playMove(index)}
            />
          ))}
        </div>

        {/* Click-to-restart overlay — only appears when game is over */}
        {isOver && (
          <button
            type="button"
            onClick={() => reset(startingPlayer)}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg"
            style={{ background: 'rgba(247, 244, 239, 0.0)' }}
          >
            <span className="text-base font-semibold text-stone-700">{statusText}</span>
            <span className="text-xs text-stone-400">click to play again</span>
          </button>
        )}
      </div>

      <div className="flex-1" />

      {/* Controls */}
      <div className="mt-6 space-y-2">
        <div className="flex overflow-hidden rounded-lg border border-stone-200">
          {(['X', 'O'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setStartingPlayer(p)}
              className={[
                'flex-1 py-2 text-xs font-semibold transition-colors',
                startingPlayer === p
                  ? 'bg-stone-100 text-stone-700'
                  : 'text-stone-400 hover:text-stone-600',
              ].join(' ')}
            >
              {p === 'X' ? 'You first' : 'AI first'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => reset(startingPlayer)}
          className="w-full rounded-lg border border-stone-200 py-2 text-xs font-semibold text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-600"
        >
          New game
        </button>
      </div>
    </div>
  )
}
