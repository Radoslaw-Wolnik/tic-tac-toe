import { cloneBoard, createEmptyBoard, getWinner, scoreOutcome, stateToKey } from './evaluate'
import type { Board, GameGraph, GameNode, MoveEdge, Player, StateKey } from '../types'

const MOVE_PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7] as const

function compareMoves(a: number, b: number): number {
  return (
    MOVE_PREFERENCE.indexOf(a as (typeof MOVE_PREFERENCE)[number]) -
    MOVE_PREFERENCE.indexOf(b as (typeof MOVE_PREFERENCE)[number])
  )
}

function betterFor(player: Player, candidate: MoveEdge, currentBest: MoveEdge | null): boolean {
  if (!currentBest) return true
  if (candidate.score !== currentBest.score) {
    return player === 'O' ? candidate.score > currentBest.score : candidate.score < currentBest.score
  }
  return compareMoves(candidate.move, currentBest.move) < 0
}

function buildNode(
  board: Board,
  playerToMove: Player,
  depth: number,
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

  for (const move of moves) {
    const nextBoard = cloneBoard(board)
    nextBoard[move] = playerToMove
    const nextPlayer: Player = playerToMove === 'X' ? 'O' : 'X'
    const child = buildNode(nextBoard, nextPlayer, depth + 1, cache)
    node.children.push({ move, key: child.key, score: child.score })
  }

  let best: MoveEdge | null = null
  for (const edge of node.children) {
    if (betterFor(playerToMove, edge, best)) best = edge
  }

  node.bestMove = best?.move ?? null
  node.score = best?.score ?? 0
  cache.set(key, node)
  return node
}

export function buildGameGraph(startingPlayer: Player = 'X'): GameGraph {
  const cache = new Map<StateKey, GameNode>()
  const root = buildNode(createEmptyBoard(), startingPlayer, 0, cache)
  return { rootKey: root.key, nodes: cache }
}

export function getNodeByState(
  board: Board,
  playerToMove: Player,
  nodes: Map<StateKey, GameNode>,
): GameNode | null {
  return nodes.get(stateToKey(board, playerToMove)) ?? null
}
