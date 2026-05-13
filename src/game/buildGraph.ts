import { cloneBoard, createEmptyBoard, getWinner, scoreOutcome, stateToKey } from './evaluate'
import type { Board, GameGraph, GameNode, MoveEdge, Player, StateKey } from '../types'

const MOVE_PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7] as const

function compareMoves(a: number, b: number): number {
  return (
    MOVE_PREFERENCE.indexOf(a as (typeof MOVE_PREFERENCE)[number]) -
    MOVE_PREFERENCE.indexOf(b as (typeof MOVE_PREFERENCE)[number])
  )
}

/**
 * Build the game node using minimax with alpha-beta pruning.
 * O = maximising player, X = minimising player.
 * The same board reached via different paths reuses the cached result (DAG property).
 */
function buildNode(
  board: Board,
  playerToMove: Player,
  depth: number,
  alpha: number,
  beta: number,
  cache: Map<StateKey, GameNode>,
): GameNode {
  const key = stateToKey(board, playerToMove)
  const cached = cache.get(key)
  if (cached) return cached

  const outcome = getWinner(board)
  const node: GameNode = {
    key,
    board: cloneBoard(board),
    playerToMove,
    outcome,
    score: 0,
    depth,
    children: [],
    bestMove: null,
    alpha,
    beta,
    pruningCutoff: false,
  }

  if (outcome) {
    node.score = scoreOutcome(outcome, depth)
    cache.set(key, node)
    return node
  }

  const moves = board
    .map((cell, index) => (cell === null ? index : null))
    .filter((move): move is number => move !== null)
    .sort(compareMoves)

  const isMaximising = playerToMove === 'O'
  let localAlpha = alpha
  let localBeta = beta
  let bestMove: number | null = null
  let bestScore = isMaximising ? -Infinity : Infinity
  let cutoffTriggered = false

  for (const move of moves) {
    if (cutoffTriggered) {
      // Build the key for the pruned child so the edge is renderable
      const pruned = cloneBoard(board)
      pruned[move] = playerToMove
      const prunedKey = stateToKey(pruned, playerToMove === 'X' ? 'O' : 'X')
      node.children.push({ move, key: prunedKey, score: 0, pruned: true })
      continue
    }

    const nextBoard = cloneBoard(board)
    nextBoard[move] = playerToMove
    const nextPlayer: Player = playerToMove === 'X' ? 'O' : 'X'
    const child = buildNode(nextBoard, nextPlayer, depth + 1, localAlpha, localBeta, cache)

    const edge: MoveEdge = { move, key: child.key, score: child.score, pruned: false }
    node.children.push(edge)

    if (isMaximising) {
      if (child.score > bestScore) { bestScore = child.score; bestMove = move }
      localAlpha = Math.max(localAlpha, bestScore)
      if (localAlpha >= localBeta) { cutoffTriggered = true; node.pruningCutoff = true }
    } else {
      if (child.score < bestScore) { bestScore = child.score; bestMove = move }
      localBeta = Math.min(localBeta, bestScore)
      if (localBeta <= localAlpha) { cutoffTriggered = true; node.pruningCutoff = true }
    }
  }

  node.bestMove = bestMove
  node.score = isFinite(bestScore) ? bestScore : 0
  node.alpha = localAlpha
  node.beta = localBeta
  cache.set(key, node)
  return node
}

export function buildGameGraph(startingPlayer: Player = 'X'): GameGraph {
  const cache = new Map<StateKey, GameNode>()
  const root = buildNode(createEmptyBoard(), startingPlayer, 0, -Infinity, Infinity, cache)
  return { rootKey: root.key, nodes: cache }
}

export function getNodeByState(
  board: Board,
  playerToMove: Player,
  nodes: Map<StateKey, GameNode>,
): GameNode | null {
  return nodes.get(stateToKey(board, playerToMove)) ?? null
}
