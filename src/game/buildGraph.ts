import { cloneBoard, createEmptyBoard, getWinner, scoreOutcome, stateToKey } from './evaluate'
import type { Board, Cell, GameGraph, GameNode, MoveEdge, Outcome, Player, StateKey } from '../types'

const AI_PLAYER: Player = 'O'
const HUMAN_PLAYER: Player = 'X'
const MOVE_PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7] as const

function movePreferenceIndex(move: number): number {
  return MOVE_PREFERENCE.indexOf(move as (typeof MOVE_PREFERENCE)[number])
}

function compareMoves(a: number, b: number): number {
  return movePreferenceIndex(a) - movePreferenceIndex(b)
}

function getLegalMoves(board: Board): number[] {
  return board
    .map((cell, index) => (cell === null ? index : null))
    .filter((move): move is number => move !== null)
    .sort(compareMoves)
}

function nextPlayer(player: Player): Player {
  return player === HUMAN_PLAYER ? AI_PLAYER : HUMAN_PLAYER
}

function terminalWinChance(outcome: Exclude<Outcome, null>): number {
  if (outcome === AI_PLAYER) return 1
  return 0
}

function isBetterCandidate(
  playerToMove: Player,
  candidateMove: number,
  candidateScore: number,
  candidateWinChance: number,
  bestMove: number | null,
  bestScore: number,
  bestWinChance: number,
): boolean {
  if (bestMove === null) return true

  if (playerToMove === AI_PLAYER) {
    if (candidateScore !== bestScore) return candidateScore > bestScore
    if (candidateWinChance !== bestWinChance) return candidateWinChance > bestWinChance
  } else {
    if (candidateScore !== bestScore) return candidateScore < bestScore
    if (candidateWinChance !== bestWinChance) return candidateWinChance < bestWinChance
  }

  return compareMoves(candidateMove, bestMove) < 0
}

/**
 * Build every reachable board state exactly.
 *
 * Alpha-beta pruning is useful for search, but a pruned node is only a bound
 * for that search window. The DAG cache must hold exact minimax values, so the
 * canonical graph is solved without pruning and annotated afterwards.
 */
function buildSolvedNode(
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
    winChance: 0,
    depth,
    children: [],
    bestMove: null,
    alpha: -Infinity,
    beta: Infinity,
    pruningCutoff: false,
  }

  if (outcome !== null) {
    node.score = scoreOutcome(outcome, depth)
    node.winChance = terminalWinChance(outcome)
    cache.set(key, node)
    return node
  }

  const isAiTurn = playerToMove === AI_PLAYER
  let bestMove: number | null = null
  let bestScore = isAiTurn ? -Infinity : Infinity
  let bestWinChance = isAiTurn ? -Infinity : Infinity
  let randomReplyWinChance = 0

  for (const move of getLegalMoves(board)) {
    const nextBoard = cloneBoard(board)
    nextBoard[move] = playerToMove as Cell

    const child = buildSolvedNode(nextBoard, nextPlayer(playerToMove), depth + 1, cache)
    const edge: MoveEdge = { move, key: child.key, score: child.score, pruned: false }

    node.children.push(edge)
    randomReplyWinChance += child.winChance

    if (
      isBetterCandidate(
        playerToMove,
        move,
        child.score,
        child.winChance,
        bestMove,
        bestScore,
        bestWinChance,
      )
    ) {
      bestMove = move
      bestScore = child.score
      bestWinChance = child.winChance
    }
  }

  node.bestMove = bestMove
  node.score = isFinite(bestScore) ? bestScore : 0
  node.winChance = isAiTurn
    ? (isFinite(bestWinChance) ? bestWinChance : 0)
    : randomReplyWinChance / node.children.length

  cache.set(key, node)
  return node
}

function annotateAlphaBeta(
  node: GameNode,
  nodes: Map<StateKey, GameNode>,
  alpha: number,
  beta: number,
  visited: Set<StateKey>,
): number {
  if (visited.has(node.key)) return node.score
  visited.add(node.key)

  node.alpha = alpha
  node.beta = beta
  node.pruningCutoff = false

  if (node.outcome !== null) return node.score

  const isMaximising = node.playerToMove === AI_PLAYER
  let localAlpha = alpha
  let localBeta = beta
  let cutoffTriggered = false

  for (const edge of node.children) {
    if (cutoffTriggered) {
      edge.pruned = true
      continue
    }

    const child = nodes.get(edge.key)
    if (!child) continue

    const childScore = annotateAlphaBeta(child, nodes, localAlpha, localBeta, visited)

    if (isMaximising) {
      localAlpha = Math.max(localAlpha, childScore)
      if (localAlpha >= localBeta) {
        cutoffTriggered = true
        node.pruningCutoff = true
      }
    } else {
      localBeta = Math.min(localBeta, childScore)
      if (localBeta <= localAlpha) {
        cutoffTriggered = true
        node.pruningCutoff = true
      }
    }
  }

  node.alpha = localAlpha
  node.beta = localBeta
  return node.score
}

export function buildGameGraph(startingPlayer: Player = HUMAN_PLAYER): GameGraph {
  const cache = new Map<StateKey, GameNode>()
  const root = buildSolvedNode(createEmptyBoard(), startingPlayer, 0, cache)
  annotateAlphaBeta(root, cache, -Infinity, Infinity, new Set<StateKey>())
  return { rootKey: root.key, nodes: cache }
}

export function getNodeByState(
  board: Board,
  playerToMove: Player,
  nodes: Map<StateKey, GameNode>,
): GameNode | null {
  return nodes.get(stateToKey(board, playerToMove)) ?? null
}
