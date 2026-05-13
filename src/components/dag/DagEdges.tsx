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
        if (edge.pruned) return null
        const from = positions.get(edge.from)
        const to   = positions.get(edge.to)
        if (!from || !to) return null

        const sx = from.x + NODE_SIZE / 2, sy = from.y + NODE_SIZE
        const ex = to.x   + NODE_SIZE / 2, ey = to.y
        const cy = (sy + ey) / 2
        const d  = `M ${sx} ${sy} C ${sx} ${cy}, ${ex} ${cy}, ${ex} ${ey}`
        const edgeId = `${edge.from}->${edge.to}`
        const isBest = bestPath.edgeSet.has(edgeId)

        return (
          <motion.path
            key={`${edgeId}-${index}`}
            d={d} fill="none"
            stroke={isBest ? '#7a90b8' : '#ddd8cf'}
            strokeWidth={isBest ? 2 : 1}
            opacity={isBest ? 1 : 0.7}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        )
      })}
    </>
  )
}
