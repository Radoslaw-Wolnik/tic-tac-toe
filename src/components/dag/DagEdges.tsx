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
        const edgeId = `${edge.from}->${edge.to}`
        const isBest = bestPath.edgeSet.has(edgeId)
        if (edge.pruned && !isBest) return null

        const from = positions.get(edge.from)
        const to   = positions.get(edge.to)
        if (!from || !to) return null

        const sx = from.x + NODE_SIZE / 2
        const sy = from.y + NODE_SIZE
        const ex = to.x   + NODE_SIZE / 2
        const ey = to.y

        // Spread control points toward the target x to reduce line crossing.
        // Lines going further horizontally get more curve bias so they
        // arc away from the cluster of near-vertical sibling lines.
        const dx = ex - sx
        const verticalDist = ey - sy
        const bias = Math.min(Math.abs(dx) * 0.35, verticalDist * 0.3)

        const cp1x = sx + dx * 0.15 + (dx > 0 ? bias : -bias) * 0.2
        const cp1y = sy + verticalDist * 0.4
        const cp2x = ex - dx * 0.15 + (dx > 0 ? -bias : bias) * 0.2
        const cp2y = ey - verticalDist * 0.4

        const d = `M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${ex} ${ey}`

        return (
          <motion.path
            key={`${edgeId}-${index}`}
            d={d}
            fill="none"
            stroke={isBest ? '#7a90b8' : '#b0a898'}
            strokeWidth={isBest ? 2.5 : 1.25}
            opacity={isBest ? 1 : 0.5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        )
      })}
    </>
  )
}
