import { NODE_SIZE } from '../../dag/constants'
import { scoreLabel } from '../../dag/scoreUtils'
import type { BestPath } from '../../dag/bestPath'
import type { DagNodeLayout } from '../../dag/layout'
import { MiniBoard } from './MiniBoard'

interface DagNodesProps {
  layouts: DagNodeLayout[]
  bestPath: BestPath
  selectedKey: string | null
  currentKey: string | null
  onSelect: (key: string) => void
}

// Padding around the foreignObject so the scaled-up hover state
// doesn't get clipped by the SVG element boundary.
const PAD = 10

export function DagNodes({ layouts, bestPath, selectedKey, currentKey, onSelect }: DagNodesProps) {
  return (
    <>
      {layouts.map((item) => {
        const isBest     = bestPath.keys.has(item.node.key)
        const isSelected = selectedKey === item.node.key
        const isCurrent  = currentKey === item.node.key
        const outcome    = item.node.outcome

        let bg      = '#ffffff'
        let border  = '#ddd8cf'
        let outline = 'none'

        if (isCurrent) {
          bg = '#f5f0e6'; border = '#8b7355'; outline = '2px solid #8b7355'
        } else if (isBest) {
          bg = '#f0f4fb'; border = '#7a90b8'
        } else if (outcome === 'O') {
          bg = '#f0f7f0'; border = '#8aad8a'
        } else if (outcome === 'X') {
          bg = '#fdf0f0'; border = '#c49090'
        } else if (outcome === 'draw') {
          bg = '#f9f7f4'; border = '#c5bfb5'
        }

        if (isSelected && !isCurrent) outline = '2px solid #7a90b8'

        const scoreColor =
          item.node.score > 0 ? '#3d6b3d' :
          item.node.score < 0 ? '#7f3d3d' : '#a09080'

        return (
          // Expand the foreignObject by PAD on every side so the CSS
          // scale(1.08) hover never gets clipped. The button is offset
          // back by PAD so it visually sits at the original position.
          <foreignObject
            key={item.node.key}
            x={item.x - PAD}
            y={item.y - PAD}
            width={NODE_SIZE + PAD * 2}
            height={NODE_SIZE + PAD * 2}
            // Both attributes needed for cross-browser compatibility
            overflow="visible"
            style={{ overflow: 'visible' }}
          >
            <button
              type="button"
              onClick={() => onSelect(item.node.key)}
              className="dag-node"
              style={{
                position: 'relative',
                left: PAD,
                top: PAD,
                width: NODE_SIZE,
                height: NODE_SIZE,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 10,
                border: `1px solid ${border}`,
                outline,
                outlineOffset: '-1px',
                background: bg,
                cursor: 'pointer',
                padding: 5,
                gap: 3,
                transition: 'transform 120ms ease, filter 120ms ease, box-shadow 120ms ease',
              }}
            >
              <MiniBoard board={item.node.board} />
              <span style={{
                fontSize: 8,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                color: scoreColor,
                lineHeight: 1,
              }}>
                {scoreLabel(item.node.score)}
              </span>
            </button>
          </foreignObject>
        )
      })}
    </>
  )
}
