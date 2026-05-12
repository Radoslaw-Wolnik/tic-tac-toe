import { useEffect, useMemo, useState } from 'react'
import { useTicTacToe } from '../../game/useTicTacToe'
import { CANVAS_H, CANVAS_W, VIEWPORT_H } from '../../dag/constants'
import { buildDagLayout, buildPositionMap, EMPTY_LAYOUT } from '../../dag/layout'
import { computeBestPath, EMPTY_BEST_PATH } from '../../dag/bestPath'
import { usePanZoom } from '../../dag/usePanZoom'
import { DagEdges } from './DagEdges'
import { DagNodes } from './DagNodes'

export function DagExplorer() {
  const { treeNode, graph } = useTicTacToe()
  const root = treeNode ?? graph.nodes.get(graph.rootKey) ?? null

  const { layouts, edges } = useMemo(
    () => (root ? buildDagLayout(root, graph) : EMPTY_LAYOUT),
    [graph, root],
  )
  const positions = useMemo(() => buildPositionMap(layouts), [layouts])
  const bestPath = useMemo(
    () => (root ? computeBestPath(root, graph.nodes) : EMPTY_BEST_PATH),
    [graph.nodes, root],
  )

  const panZoom = usePanZoom()
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  useEffect(() => {
    if (root) setSelectedKey(root.key)
  }, [root])

  const selectedNode = selectedKey ? (graph.nodes.get(selectedKey) ?? null) : null

  return (
    <div className="glass-panel overflow-hidden p-5 sm:p-6">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.28em] text-slate-400">DAG visualizer</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Shared board states</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Each unique position is rendered once, even if reachable through multiple move orders.
            Blue edges represent the current best continuation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="label-chip">{layouts.length} nodes · {edges.length} edges</div>
          <button type="button" onClick={panZoom.reset} className="label-chip border-sky-400/40 text-sky-200">
            Reset view
          </button>
        </div>
      </div>

      {/* Canvas viewport */}
      <div
        className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-950/45"
        style={{ height: VIEWPORT_H }}
        onWheel={panZoom.onWheel}
        onPointerDown={panZoom.onPointerDown}
        onPointerMove={panZoom.onPointerMove}
        onPointerUp={panZoom.onPointerUp}
        onPointerLeave={panZoom.onPointerUp}
      >
        <div
          className="absolute left-0 top-0"
          style={{
            width: CANVAS_W,
            height: CANVAS_H,
            transform: `translate(${panZoom.offset.x}px, ${panZoom.offset.y}px) scale(${panZoom.scale})`,
            transformOrigin: '0 0',
            cursor: panZoom.dragging ? 'grabbing' : 'grab',
            willChange: 'transform',
          }}
        >
          <svg width={CANVAS_W} height={CANVAS_H}>
            <DagEdges edges={edges} positions={positions} bestPath={bestPath} />
            <DagNodes layouts={layouts} bestPath={bestPath} selectedKey={selectedKey} onSelect={setSelectedKey} />
          </svg>
        </div>
      </div>

      {/* Footer info panels */}
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="soft-panel p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Pan / zoom</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Drag to pan. Use the mouse wheel to zoom in and out.
          </p>
        </div>
        <div className="soft-panel p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Animated path</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            The highlighted route follows the current best move at each position.
          </p>
        </div>
        <div className="soft-panel p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Selected node</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            {selectedNode
              ? `Board key ${selectedNode.key}`
              : 'Click any node in the DAG to inspect it.'}
          </p>
        </div>
      </div>
    </div>
  )
}
