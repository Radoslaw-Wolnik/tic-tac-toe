import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTicTacToe } from '../../game/useTicTacToe'
import { NODE_SIZE } from '../../dag/constants'
import { buildDagLayout, buildPositionMap, EMPTY_LAYOUT } from '../../dag/layout'
import { computeBestPath, EMPTY_BEST_PATH } from '../../dag/bestPath'
import { usePanZoom } from '../../dag/usePanZoom'
import { DagEdges } from './DagEdges'
import { DagNodes } from './DagNodes'
import { MctsPanel } from './MctsPanel'

type Tab = 'graph' | 'mcts'

export function DagExplorer() {
  const { treeNode, graph } = useTicTacToe()
  const [tab, setTab]             = useState<Tab>('graph')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const root = treeNode ?? graph.nodes.get(graph.rootKey) ?? null

  const { layouts, edges, canvasWidth, canvasHeight } = useMemo(
    () => (root ? buildDagLayout(root, graph) : EMPTY_LAYOUT),
    [graph, root],
  )
  const positions = useMemo(() => buildPositionMap(layouts), [layouts])
  const bestPath  = useMemo(
    () => (root ? computeBestPath(root, graph.nodes) : EMPTY_BEST_PATH),
    [graph.nodes, root],
  )

  const panZoom = usePanZoom()

  // Store the root canvas coords so Re-centre can always find them
  const rootCanvasCoordsRef = useRef<{ cx: number; cy: number } | null>(null)

  useEffect(() => { if (root) setSelectedKey(root.key) }, [root])

  useLayoutEffect(() => {
    if (!root) return
    const pos = positions.get(root.key)
    if (!pos) return
    const cx = pos.x + NODE_SIZE / 2
    const cy = pos.y + NODE_SIZE / 2
    rootCanvasCoordsRef.current = { cx, cy }
    // Place root near the top-centre of the viewport
    panZoom.centerOnTop(cx, cy, 0.85)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root?.key, positions])

  function handleRecentre() {
    const coords = rootCanvasCoordsRef.current
    if (coords) panZoom.centerOnTop(coords.cx, coords.cy, 0.85)
  }

  const selectedNode = selectedKey ? (graph.nodes.get(selectedKey) ?? null) : null

  return (
    <div className="panel flex min-w-0 flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-stone-100 px-4 py-2.5">
        <div className="flex items-center gap-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
            Game graph
          </p>
          <div className="flex items-center gap-0.5">
            {(['graph', 'mcts'] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={[
                  'rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                  tab === t ? 'bg-stone-100 text-stone-700' : 'text-stone-400 hover:text-stone-600',
                ].join(' ')}
              >
                {t === 'graph' ? 'DAG' : 'MCTS'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {selectedNode && tab === 'graph' && (
            <span className="text-[11px] tabular-nums text-stone-400">
              score{' '}
              <span style={{ color: selectedNode.score > 0 ? '#3d6b3d' : selectedNode.score < 0 ? '#7f3d3d' : '#9c9489' }}>
                {selectedNode.score > 0 ? '+' : ''}{selectedNode.score}
              </span>
              {'  '}α {selectedNode.alpha === -Infinity ? '-∞' : selectedNode.alpha}
              {'  '}β {selectedNode.beta === Infinity ? '+∞' : selectedNode.beta}
            </span>
          )}
          {tab === 'graph' && (
            <button
              type="button"
              onClick={handleRecentre}
              className="text-xs font-medium text-stone-400 transition-colors hover:text-stone-600"
            >
              Re-centre
            </button>
          )}
          <span className="text-[11px] tabular-nums text-stone-300">
            {layouts.length} nodes
          </span>
        </div>
      </div>

      {/* Canvas */}
      {tab === 'graph' && (
        <>
          <div
            ref={panZoom.viewportRef}
            className="relative min-h-0 flex-1 overflow-hidden"
            style={{
              cursor: panZoom.dragging ? 'grabbing' : 'grab',
              background: '#f7f4ef',
            }}
            onPointerDown={panZoom.onPointerDown}
            onPointerMove={panZoom.onPointerMove}
            onPointerUp={panZoom.onPointerUp}
            onPointerLeave={panZoom.onPointerUp}
          >
            {/* Dot-grid — fixed to the viewport so it always fills the panel.
                The background-position tracks the pan offset so dots appear
                to move with the canvas without being clipped by canvas bounds. */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(circle, #ccc7bc 1.5px, transparent 1.5px)',
                backgroundSize: `${28 * panZoom.scale}px ${28 * panZoom.scale}px`,
                backgroundPosition: `${panZoom.offset.x % (28 * panZoom.scale)}px ${panZoom.offset.y % (28 * panZoom.scale)}px`,
              }}
            />

            {/* Canvas content — only nodes/edges move with the pan/zoom transform */}
            <div
              className="absolute left-0 top-0"
              style={{
                width: canvasWidth,
                height: canvasHeight,
                transform: `translate(${panZoom.offset.x}px, ${panZoom.offset.y}px) scale(${panZoom.scale})`,
                transformOrigin: '0 0',
                willChange: 'transform',
              }}
            >

              <svg
                width={canvasWidth}
                height={canvasHeight}
                overflow="visible"
                style={{ position: 'relative' }}
              >
                <DagEdges edges={edges} positions={positions} bestPath={bestPath} />
                <DagNodes
                  layouts={layouts}
                  bestPath={bestPath}
                  selectedKey={selectedKey}
                  currentKey={root?.key ?? null}
                  onSelect={setSelectedKey}
                />
              </svg>
            </div>

            {/* Zoom percentage badge — fixed in viewport */}
            <div
              className="pointer-events-none absolute bottom-3 right-3 rounded px-2 py-1 text-[11px] tabular-nums text-stone-400"
              style={{ background: 'rgba(247,244,239,0.9)', border: '1px solid #e5e0d8' }}
            >
              {Math.round(panZoom.scale * 100)}%
            </div>
          </div>

          {/* Legend */}
          <div
            className="shrink-0 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-stone-100 px-4 py-2"
            style={{ fontSize: 10, color: '#a09585' }}
          >
            <span className="flex items-center gap-1.5">
              <span style={{ display: 'inline-block', width: 18, height: 2.5, background: '#7a90b8', borderRadius: 2 }} />
              best line
            </span>
            <span className="flex items-center gap-1.5">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#f5f0e6', border: '1px solid #8b7355' }} />
              current position
            </span>
            <span className="flex items-center gap-1.5">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#f0f7f0', border: '1px solid #8aad8a' }} />
              AI wins
            </span>
            <span className="flex items-center gap-1.5">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#fdf0f0', border: '1px solid #c49090' }} />
              human wins
            </span>
            <span className="flex items-center gap-1.5">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#f9f7f4', border: '1px solid #c5bfb5' }} />
              draw
            </span>
            <span className="ml-auto" style={{ color: '#b8b0a5' }}>
              score: <span style={{ color: '#3d6b3d' }}>+N</span> AI advantage · <span style={{ color: '#7f3d3d' }}>−N</span> human advantage · 0 draw · |N| = speed (higher = faster win)
            </span>
          </div>
        </>
      )}

      {tab === 'mcts' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4" style={{ background: '#f7f4ef' }}>
          <MctsPanel />
        </div>
      )}
    </div>
  )
}
