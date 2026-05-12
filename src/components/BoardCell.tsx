interface BoardCellProps {
  value: string | null
  index: number
  isRecommended: boolean
  onClick: () => void
}

export function BoardCell({ value, index, isRecommended, onClick }: BoardCellProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Cell ${index + 1}${value ? `, ${value}` : ''}`}
      data-filled={value !== null}
      data-highlight={isRecommended}
      className="board-cell"
      disabled={value !== null}
    >
      <span
        className={
          value === 'X'
            ? 'text-sky-300 drop-shadow-[0_0_18px_rgba(96,165,250,0.35)]'
            : value === 'O'
              ? 'text-fuchsia-300 drop-shadow-[0_0_18px_rgba(232,121,249,0.35)]'
              : ''
        }
      >
        {value ?? ''}
      </span>
      {isRecommended && value === null ? (
        <span className="absolute inset-x-0 bottom-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-sky-300/80">
          best
        </span>
      ) : null}
    </button>
  )
}
