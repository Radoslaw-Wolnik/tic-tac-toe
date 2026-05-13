import { motion } from 'framer-motion'
import { NODE_SIZE } from '../../dag/constants'
import type { BestPath } from '../../dag/bestPath'
import type { DagEdgeLayout } from '../../dag/layout'

interface DagEdgesProps {
  edges: DagEdgeLayout[]
  positions: Map<string, { x: number; y: number }>
  bestPath: BestPath
  showPruned: boolean
}

export function DagEdges({ edges, positions, bestPath, showPruned }: DagEdgesProps) {
  return (
    <>
      {edges.map((edge, index) => {
        if (edge.pruned && !showPruned) return null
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

        let stroke = '#334155'
        let strokeWidth = 1.5
        let opacity = 0.45
        let dashArray = '6 6'
        let glowClass = ''

        if (edge.pruned) {
          stroke = '#7f1d1d'
          strokeWidth = 1
          opacity = 0.35
          dashArray = '3 8'
        } else if (isBest) {
          stroke = '#38bdf8'
          strokeWidth = 3
          opacity = 1
          dashArray = '0'
          glowClass = 'drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]'
        }

        return (
          <motion.path
            key={`${edgeKey}-${index}`}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={dashArray}
            opacity={opacity}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={glowClass}
          />
        )
      })}
    </>
  )
}
