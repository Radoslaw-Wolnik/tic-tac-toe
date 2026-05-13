import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { useTicTacToe } from '../../game/useTicTacToe'
import { VIEWPORT_H, NODE_SIZE } from '../../dag/constants'
import { buildDagLayout, buildPositionMap, EMPTY_LAYOUT } from '../../dag/layout'
import { computeBestPath, EMPTY_BEST_PATH } from '../../dag/bestPath'
import { usePanZoom } from '../../dag/usePanZoom'
import { DagEdges } from './DagEdges'
import { DagNodes } from './DagNodes'
import { MctsPanel } from './MctsPanel'

type Tab = 'dag' | 'mcts'

export function DagExplorer() {
  const { treeNode, graph } = useTicTacToe()
  const [tab, setTab] = useState<Tab>('dag')
  const [showPruned, setShowPruned] = useState(false)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const root = treeNode ?? graph.nodes.get(graph.rootKey) ?? null

  const { layouts, edges, canvasWidth, canvasHeight } = useMemo(
    () => (root ? buildDagLayout(root, graph) : EMPTY_LAYOUT),
    [graph, root],
  )
  const positions = useMemo(() => buildPositionMap(layouts), [layouts])
  const bestPath = useMemo(
    () => (root ? computeBestPath(root, graph.nodes) : EMPTY_BEST_PATH),
    [graph.nodes, root],
  )

  // viewportRef lives inside the hook — it registers a native { passive: false }
  // wheel listener so zooming doesn't also scroll the page.
  const panZoom = usePanZoom()

  // Keep selected node in sync with live game state
  useEffect(() => {
    if (root) setSelectedKey(root.key)
  }, [root])

  // Auto-centre viewport on the current game node whenever it changes
  useLayoutEffect(() => {
    if (!root) return
    const pos = positions.get(root.key)
    if (!pos) return
    const vw = panZoom.viewportRef.current?.clientWidth ?? 900
    panZoom.centerOn(
      pos.x + NODE_SIZE / 2,
      pos.y + NODE_SIZE / 2,
      vw,
      VIEWPORT_H,
      0.85,
    )
  // centerOn is stable (useCallback with no deps), root.key + positions are the real triggers
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root?.key, positions])

  const selectedNode = selectedKey ? (graph.nodes.get(selectedKey) ?? null) : null
  const nonPrunedEdges = edges.filter((e) => !e.pruned).length
  const prunedEdges = edges.length - nonPrunedEdges

  return (
    <div className="glass-panel overflow-hidden p-5 sm:p-6">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.28em] text-slate-400">DAG visualizer</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Shared board states</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-400">
            Each unique position is stored once. The fuchsia ring marks the current game state.
            Blue edges are the best continuation found by minimax.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="label-chip">{layouts.length} nodes</div>
          <div className="label-chip">{nonPrunedEdges} edges</div>
          {prunedEdges > 0 && (
            <div className="label-chip text-rose-300/70">{prunedEdges} pruned</div>
          )}
          <button
            type="button"
            onClick={() => setShowPruned((p) => !p)}
            className={[
              'label-chip border transition',
              showPruned
                ? 'border-rose-500/50 bg-rose-950/40 text-rose-300'
                : 'border-slate-600 text-slate-400 hover:text-slate-200',
            ].join(' ')}
          >
            {showPruned ? 'Hide pruned' : 'Show pruned'}
          </button>
          <button type="button" onClick={panZoom.reset} className="label-chip border-sky-400/40 text-sky-200">
            Reset view
          </button>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="mb-4 flex w-fit items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/50 p-1">
        {(['dag', 'mcts'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={[
              'rounded-lg px-4 py-1.5 text-sm font-semibold transition',
              tab === t ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-slate-200',
            ].join(' ')}
          >
            {t === 'dag' ? 'Graph' : 'MCTS'}
          </button>
        ))}
      </div>

      {tab === 'dag' && (
        <>
          {/* Canvas viewport — viewportRef from hook handles wheel passivity */}
          <div
            ref={panZoom.viewportRef}
            className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-950/45"
            style={{ height: VIEWPORT_H }}
            onPointerDown={panZoom.onPointerDown}
            onPointerMove={panZoom.onPointerMove}
            onPointerUp={panZoom.onPointerUp}
            onPointerLeave={panZoom.onPointerUp}
          >
            {/* Subtle dot grid */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage: 'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }}
            />

            <div
              className="absolute left-0 top-0"
              style={{
                width: canvasWidth,
                height: canvasHeight,
                transform: `translate(${panZoom.offset.x}px, ${panZoom.offset.y}px) scale(${panZoom.scale})`,
                transformOrigin: '0 0',
                cursor: panZoom.dragging ? 'grabbing' : 'grab',
                willChange: 'transform',
              }}
            >
              <svg width={canvasWidth} height={canvasHeight} overflow="visible">
                <DagEdges
                  edges={edges}
                  positions={positions}
                  bestPath={bestPath}
                  showPruned={showPruned}
                />
                <DagNodes
                  layouts={layouts}
                  bestPath={bestPath}
                  selectedKey={selectedKey}
                  currentKey={root?.key ?? null}
                  showPruned={showPruned}
                  onSelect={setSelectedKey}
                />
              </svg>
            </div>

            {/* Zoom level indicator */}
            <div className="absolute bottom-3 right-3 rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1 text-[11px] tabular-nums text-slate-400 backdrop-blur">
              {Math.round(panZoom.scale * 100)}%
            </div>
          </div>

          {/* Footer info panels */}
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="soft-panel p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Alpha-beta pruning</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {prunedEdges > 0
                  ? `${prunedEdges} branches skipped — they can't change the optimal result.`
                  : 'No branches pruned at this depth.'}
                {' '}Toggle "Show pruned" to see them in red.
              </p>
            </div>
            <div className="soft-panel p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Best path</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Blue edges trace optimal play from the current position.
                Fuchsia ring = where you are now. Graph auto-centres on each move.
              </p>
            </div>
            <div className="soft-panel p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Selected node</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {selectedNode
                  ? `Score ${selectedNode.score > 0 ? '+' : ''}${selectedNode.score} · α=${
                      selectedNode.alpha === -Infinity ? '-∞' : selectedNode.alpha
                    } · β=${selectedNode.beta === Infinity ? '+∞' : selectedNode.beta}`
                  : 'Click any node to inspect its minimax score and α/β window.'}
              </p>
            </div>
          </div>
        </>
      )}

      {tab === 'mcts' && <MctsPanel />}
    </div>
  )
}
