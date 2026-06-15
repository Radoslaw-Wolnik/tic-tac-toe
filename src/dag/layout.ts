import { LAYER_GAP, MAX_DEPTH, NODE_SIZE, NODE_H_GAP } from './constants'
import type { GameGraph, GameNode } from '../types'

export interface DagNodeLayout {
  node: GameNode
  x: number
  y: number
  depth: number
}

export interface DagEdgeLayout {
  from: string
  to: string
  pruned: boolean
}

export interface DagLayout {
  layouts: DagNodeLayout[]
  edges: DagEdgeLayout[]
  canvasWidth: number
  canvasHeight: number
}

export const EMPTY_LAYOUT: DagLayout = {
  layouts: [],
  edges: [],
  canvasWidth: 800,
  canvasHeight: 400,
}

/**
 * Builds a proper layered DAG layout.
 *
 * Key improvements over the naive version:
 * - Canvas width grows dynamically based on the widest layer
 * - Nodes are spaced by NODE_SIZE + NODE_H_GAP so they never overlap
 * - Layers are centred on the canvas so the root sits in the middle
 */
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
      if (edge.pruned && edge.move !== node.bestMove) continue

      const child = graph.nodes.get(edge.key)
      // Some pruned children are only annotations from the alpha-beta pass.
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

      edges.push({ from: node.key, to: child.key, pruned: edge.pruned })
    }
  }

  // Work out how wide the canvas needs to be
  const cellSize = NODE_SIZE + NODE_H_GAP
  const maxLayerCount = Math.max(1, ...Array.from(nodesByDepth.values()).map((v) => v.length))
  const canvasWidth = Math.max(800, maxLayerCount * cellSize + NODE_H_GAP * 2)

  const layouts: DagNodeLayout[] = []
  const maxDepth = Math.max(0, ...Array.from(nodesByDepth.keys()))
  const canvasHeight = 60 + (maxDepth + 1) * LAYER_GAP + NODE_SIZE + 40

  for (let depth = 0; depth <= maxDepth; depth++) {
    const keys = nodesByDepth.get(depth) ?? []
    const totalWidth = keys.length * cellSize - NODE_H_GAP
    const startX = (canvasWidth - totalWidth) / 2   // centre the layer

    keys.forEach((key, index) => {
      const node = graph.nodes.get(key)
      if (!node) return
      layouts.push({
        node,
        x: startX + index * cellSize,
        y: 40 + depth * LAYER_GAP,
        depth,
      })
    })
  }

  return { layouts, edges, canvasWidth, canvasHeight }
}

export function buildPositionMap(
  layouts: DagNodeLayout[],
): Map<string, { x: number; y: number }> {
  const map = new Map<string, { x: number; y: number }>()
  for (const item of layouts) map.set(item.node.key, { x: item.x, y: item.y })
  return map
}
