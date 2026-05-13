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
  currentKey: string | null   // the live game's current board state
  showPruned: boolean
  onSelect: (key: string) => void
}

/** Cluster backdrop behind terminal nodes of the same outcome type */
function ClusterBackdrops({ layouts }: { layouts: DagNodeLayout[] }) {
  const terminal = layouts.filter((l) => l.node.outcome !== null)
  if (terminal.length === 0) return null

  const byOutcome = {
    O: terminal.filter((l) => l.node.outcome === 'O'),
    X: terminal.filter((l) => l.node.outcome === 'X'),
    draw: terminal.filter((l) => l.node.outcome === 'draw'),
  }

  const PAD = 14

  function backdrop(nodes: DagNodeLayout[], fill: string, label: string) {
    if (nodes.length === 0) return null
    const xs = nodes.map((n) => n.x)
    const ys = nodes.map((n) => n.y)
    const x = Math.min(...xs) - PAD
    const y = Math.min(...ys) - PAD
    const w = Math.max(...xs) + NODE_SIZE + PAD - x
    const h = Math.max(...ys) + NODE_SIZE + PAD - y
    return (
      <g key={label}>
        <rect
          x={x} y={y} width={w} height={h}
          rx={18}
          fill={fill}
          opacity={0.07}
          stroke={fill}
          strokeOpacity={0.18}
          strokeWidth={1.5}
        />
        <text
          x={x + 10} y={y - 6}
          fontSize={10}
          fill={fill}
          opacity={0.55}
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fontWeight="600"
          letterSpacing="0.08em"
          textTransform="uppercase"
        >
          {label}
        </text>
      </g>
    )
  }

  return (
    <>
      {backdrop(byOutcome.O, '#34d399', 'AI WIN')}
      {backdrop(byOutcome.X, '#f87171', 'HUMAN WIN')}
      {backdrop(byOutcome.draw, '#94a3b8', 'DRAW')}
    </>
  )
}

export function DagNodes({
  layouts,
  bestPath,
  selectedKey,
  currentKey,
  showPruned,
  onSelect,
}: DagNodesProps) {
  // Build set of keys that are on pruned-only paths
  // (nodes that appear only as targets of pruned edges)
  const visibleLayouts = showPruned
    ? layouts
    : layouts.filter((item) => {
        // Keep if not pruning info is available or node is explicitly in graph
        return item.node.outcome !== undefined
      })

  return (
    <>
      <ClusterBackdrops layouts={visibleLayouts.filter((l) => l.node.outcome !== null)} />

      {visibleLayouts.map((item) => {
        const isBest = bestPath.keys.has(item.node.key)
        const isSelected = selectedKey === item.node.key
        const isCurrent = currentKey === item.node.key
        const isTerminal = item.node.outcome !== null

        let borderClass = 'border-slate-700 bg-slate-900/95'
        if (isCurrent) borderClass = 'border-fuchsia-400 bg-fuchsia-500/10 shadow-[0_0_22px_rgba(232,121,249,0.25)]'
        else if (isBest) borderClass = 'border-sky-400 bg-sky-500/15 shadow-[0_0_18px_rgba(56,189,248,0.18)]'
        else if (isTerminal && item.node.outcome === 'O') borderClass = 'border-emerald-600/60 bg-emerald-950/40'
        else if (isTerminal && item.node.outcome === 'X') borderClass = 'border-rose-700/60 bg-rose-950/40'
        else if (isTerminal) borderClass = 'border-slate-600 bg-slate-900/60'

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
              whileHover={{ scale: 1.06, zIndex: 10 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelect(item.node.key)}
              title={`α=${item.node.alpha === -Infinity ? '-∞' : item.node.alpha}  β=${item.node.beta === Infinity ? '+∞' : item.node.beta}`}
              className={[
                'flex h-full w-full flex-col items-center justify-center rounded-2xl border p-1.5 text-white transition',
                borderClass,
                isSelected ? 'ring-2 ring-white/60' : '',
              ].join(' ')}
            >
              <MiniBoard board={item.node.board} />
              <div className={['mt-1 text-[9px] font-black tabular-nums leading-none', scoreTone(item.node.score)].join(' ')}>
                {scoreLabel(item.node.score)}
              </div>
              {isCurrent && (
                <div className="mt-0.5 text-[8px] font-semibold uppercase tracking-widest text-fuchsia-300/80">
                  now
                </div>
              )}
            </motion.button>
          </foreignObject>
        )
      })}
    </>
  )
}
