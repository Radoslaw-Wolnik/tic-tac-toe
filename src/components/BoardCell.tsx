import { motion } from 'framer-motion'

interface BoardCellProps {
  value: string | null
  index: number
  isRecommended: boolean
  isConsidering: boolean   // AI is currently evaluating this cell
  isThinking: boolean      // AI thinking is active at all
  onClick: () => void
}

export function BoardCell({
  value,
  index,
  isRecommended,
  isConsidering,
  isThinking,
  onClick,
}: BoardCellProps) {
  const isEmpty = value === null

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={`Cell ${index + 1}${value ? `, ${value}` : ''}`}
      data-filled={!isEmpty}
      data-highlight={isRecommended}
      disabled={!isEmpty || isThinking}
      className={[
        'board-cell relative',
        isConsidering ? 'ring-2 ring-amber-400 border-amber-400/70 bg-amber-950/30' : '',
      ].join(' ')}
      animate={isConsidering ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={isConsidering ? { duration: 0.25, repeat: Infinity } : {}}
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
      {isRecommended && isEmpty && !isThinking ? (
        <span className="absolute inset-x-0 bottom-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-sky-300/80">
          best
        </span>
      ) : null}
      {isConsidering && isEmpty ? (
        <span className="absolute inset-x-0 bottom-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-300/80">
          …
        </span>
      ) : null}
    </motion.button>
  )
}
