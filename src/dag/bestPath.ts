import type { GameGraph, GameNode } from '../types'

export interface BestPath {
  keys: Set<string>
  edgeSet: Set<string>
}

export const EMPTY_BEST_PATH: BestPath = { keys: new Set(), edgeSet: new Set() }

export function computeBestPath(
  root: GameNode | null,
  nodes: GameGraph['nodes'],
): BestPath {
  const keys = new Set<string>()
  const edgeSet = new Set<string>()
  let current: GameNode | null = root

  while (current !== null) {
    keys.add(current.key)

    const bestMove = current.bestMove
    if (bestMove === null) break

    const edge = current.children.find((candidate) => candidate.move === bestMove)
    if (!edge) break

    edgeSet.add(`${current.key}->${edge.key}`)
    current = nodes.get(edge.key) ?? null
  }

  return { keys, edgeSet }
}
