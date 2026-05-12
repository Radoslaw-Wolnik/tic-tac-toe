import { motion } from 'framer-motion'
import { NODE_SIZE } from '../../dag/constants'
import type { BestPath } from '../../dag/bestPath'
import type { DagEdgeLayout } from '../../dag/layout'

interface DagEdgesProps {
  edges: DagEdgeLayout[]
  positions: Map<string, { x: number; y: number }>
  bestPath: BestPath
}

export function DagEdges({ edges, positions, bestPath }: DagEdgesProps) {
  return (
    <>
      {edges.map((edge, index) => {
        const from = positions.get(edge.from)
        const to = positions.get(edge.to)
        if (!from || !to) return null

        const startX = from.x + NODE_SIZE / 2
        const startY = from.y + NODE_SIZE
        const endX = to.x + NODE_SIZE / 2
        const endY = to.y
        const controlY = (startY + endY) / 2
        const d = `M ${startX} ${startY} C ${startX} ${controlY}, ${endX} ${controlY}, ${endX} ${endY}`
        const edgeKey = `${edge.from}->${edge.to}`
        const isBest = bestPath.edgeSet.has(edgeKey)

        return (
          <motion.path
            key={`${edgeKey}-${index}`}
            d={d}
            fill="none"
            stroke={isBest ? '#38bdf8' : '#334155'}
            strokeWidth={isBest ? 3 : 1.5}
            strokeDasharray={isBest ? '0' : '6 6'}
            opacity={isBest ? 1 : 0.55}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: isBest ? 1 : 0.55 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className={isBest ? 'drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]' : ''}
          />
        )
      })}
    </>
  )
}
