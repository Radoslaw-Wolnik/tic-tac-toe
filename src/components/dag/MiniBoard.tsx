import type { Board } from '../../types'

interface MiniBoardProps {
  board: Board
}

export function MiniBoard({ board }: MiniBoardProps) {
  return (
    <div className="grid grid-cols-3 gap-0.5">
      {board.map((cell, index) => (
        <div
          key={index}
          className="flex h-5 w-5 items-center justify-center rounded border border-slate-700 bg-slate-950 text-[10px] font-bold"
        >
          <span
            className={
              cell === 'X'
                ? 'text-sky-300'
                : cell === 'O'
                  ? 'text-fuchsia-300'
                  : 'text-slate-600'
            }
          >
            {cell ?? '·'}
          </span>
        </div>
      ))}
    </div>
  )
}
