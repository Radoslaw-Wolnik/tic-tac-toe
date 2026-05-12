import { CANVAS_W, LAYER_GAP, MAX_DEPTH, NODE_SIZE } from './constants'
import type { GameGraph, GameNode } from '../types'

export interface DagNodeLayout {
  node: GameNode
  x: number
  y: number
}

export interface DagEdgeLayout {
  from: string
  to: string
}

export interface DagLayout {
  layouts: DagNodeLayout[]
  edges: DagEdgeLayout[]
}

export const EMPTY_LAYOUT: DagLayout = { layouts: [], edges: [] }

export function buildDagLayout(root: GameNode, graph: GameGraph): DagLayout {
  const assignedDepth = new Map<string, number>()
  const nodesByDepth = new Map<number, string[]>()
  const edges: DagEdgeLayout[] = []
  const queue: Array<{ node: GameNode; depth: number }> = [{ node: root, depth: 0 }]

  assignedDepth.set(root.key, 0)
  nodesByDepth.set(0, [root.key])

  while (queue.length > 0) {
    const { node, depth } = queue.shift()!
    if (depth >= MAX_DEPTH) continue

    for (const edge of node.children) {
      const child = graph.nodes.get(edge.key)
      if (!child) continue

      const nextDepth = depth + 1
      const prevDepth = assignedDepth.get(child.key)

      if (prevDepth === undefined || nextDepth < prevDepth) {
        assignedDepth.set(child.key, nextDepth)
        const layer = nodesByDepth.get(nextDepth) ?? []
        if (!layer.includes(child.key)) layer.push(child.key)
        nodesByDepth.set(nextDepth, layer)
        queue.push({ node: child, depth: nextDepth })
      }

      edges.push({ from: node.key, to: child.key })
    }
  }

  const layouts: DagNodeLayout[] = []
  const maxLayer = Math.max(0, ...Array.from(nodesByDepth.keys()))

  for (let depth = 0; depth <= maxLayer; depth++) {
    const keys = nodesByDepth.get(depth) ?? []
    const spread = Math.max(keys.length - 1, 0)
    const usableWidth = CANVAS_W - 160
    const startX = 80

    keys.forEach((key, index) => {
      const node = graph.nodes.get(key)
      if (!node) return

      const x =
        spread === 0
          ? CANVAS_W / 2 - NODE_SIZE / 2
          : startX + (usableWidth / spread) * index - NODE_SIZE / 2

      layouts.push({ node, x, y: 40 + depth * LAYER_GAP })
    })
  }

  return { layouts, edges }
}

export function buildPositionMap(layouts: DagNodeLayout[]): Map<string, { x: number; y: number }> {
  const map = new Map<string, { x: number; y: number }>()
  for (const item of layouts) map.set(item.node.key, { x: item.x, y: item.y })
  return map
}
