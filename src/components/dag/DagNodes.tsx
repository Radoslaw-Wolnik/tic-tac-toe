import { motion } from 'framer-motion'
import { NODE_SIZE } from '../../dag/constants'
import { scoreTone, scoreLabel } from '../../dag/scoreUtils'
import type { BestPath } from '../../dag/bestPath'
import type { DagNodeLayout } from '../../dag/layout'
import { MiniBoard } from './MiniBoard'

interface DagNodesProps {
  layouts: DagNodeLayout[]
  bestPath: BestPath
  selectedKey: string | null
  onSelect: (key: string) => void
}

export function DagNodes({ layouts, bestPath, selectedKey, onSelect }: DagNodesProps) {
  return (
    <>
      {layouts.map((item) => {
        const isBest = bestPath.keys.has(item.node.key)
        const isSelected = selectedKey === item.node.key

        return (
          <foreignObject
            key={item.node.key}
            x={item.x}
            y={item.y}
            width={NODE_SIZE}
            height={NODE_SIZE}
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(item.node.key)}
              className={[
                'flex h-full w-full flex-col items-center justify-center rounded-2xl border p-2 text-white transition',
                isBest
                  ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_18px_rgba(56,189,248,0.18)]'
                  : 'border-slate-700 bg-slate-900/95',
                isSelected ? 'ring-2 ring-fuchsia-400' : '',
              ].join(' ')}
            >
              <MiniBoard board={item.node.board} />
              <div className={['mt-1 text-[10px] font-black tabular-nums', scoreTone(item.node.score)].join(' ')}>
                {scoreLabel(item.node.score)}
              </div>
            </motion.button>
          </foreignObject>
        )
      })}
    </>
  )
}
