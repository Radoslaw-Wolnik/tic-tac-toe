import type { Board } from '../../types'

export function MiniBoard({ board }: { board: Board }) {
  return (
    <div className="grid grid-cols-3 gap-px">
      {board.map((cell, i) => (
        <div
          key={i}
          className="flex h-[17px] w-[17px] items-center justify-center rounded-sm text-[8px] font-bold"
          style={{ background: '#faf8f4', border: '1px solid #ddd8cf' }}
        >
          <span style={{ color: cell === 'X' ? '#44537a' : cell === 'O' ? '#3d2e1e' : '#ddd8cf' }}>
            {cell ?? '·'}
          </span>
        </div>
      ))}
    </div>
  )
}
