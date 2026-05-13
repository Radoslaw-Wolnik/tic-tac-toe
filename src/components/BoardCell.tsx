import { motion } from 'framer-motion'

interface BoardCellProps {
  value: string | null
  index: number
  isRecommended: boolean
  isConsidering: boolean
  isThinking: boolean
  onClick: () => void
}

export function BoardCell({ value, index, isRecommended, isConsidering, isThinking, onClick }: BoardCellProps) {
  const isEmpty = value === null

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={`Cell ${index + 1}${value ? `, ${value}` : ''}`}
      disabled={!isEmpty || isThinking}
      data-highlight={isRecommended}
      className={['board-cell', isConsidering ? 'border-amber-400 bg-amber-50' : ''].join(' ')}
      animate={isConsidering ? { opacity: [1, 0.55, 1] } : { opacity: 1 }}
      transition={isConsidering ? { duration: 0.38, repeat: Infinity } : {}}
    >
      {/* X in warm ink blue, O in dark graphite */}
      <span style={{ color: value === 'X' ? '#44537a' : value === 'O' ? '#3d2e1e' : undefined }}>
        {value ?? ''}
      </span>

      {/* Tiny pencil dot for best-move hint */}
      {isRecommended && isEmpty && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="h-2 w-2 rounded-full" style={{ background: '#8b7355', opacity: 0.45 }} />
        </span>
      )}
    </motion.button>
  )
}
