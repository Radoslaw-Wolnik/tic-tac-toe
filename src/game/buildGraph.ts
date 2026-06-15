import { WIN_LINES, cloneBoard, createEmptyBoard, getWinner, scoreOutcome, stateToKey } from './evaluate'
import type { Board, Cell, GameGraph, GameNode, MoveEdge, Outcome, Player, StateKey } from '../types'

const AI_PLAYER: Player = 'O'
const HUMAN_PLAYER: Player = 'X'
const MOVE_PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7] as const
const CENTER = 4
const CORNERS = [0, 2, 6, 8] as const
const OPPOSITE_CORNER: Readonly<Record<number, number>> = {
  0: 8,
  2: 6,
  6: 2,
  8: 0,
}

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

function isCorner(move: number): boolean {
  return CORNERS.includes(move as (typeof CORNERS)[number])
}

function countMarks(board: Board, player: Player): number {
  return board.filter((cell) => cell === player).length
}

function getWinningMoves(board: Board, player: Player): number[] {
  const moves = new Set<number>()

  for (const line of WIN_LINES) {
    const playerMarks = line.filter((index) => board[index] === player).length
    const empty = line.filter((index) => board[index] === null)
    if (playerMarks === 2 && empty.length === 1) moves.add(empty[0])
  }

  return [...moves].sort(compareMoves)
}

function playMove(board: Board, player: Player, move: number): Board {
  const nextBoard = cloneBoard(board)
  nextBoard[move] = player as Cell
  return nextBoard
}

function createsFork(board: Board, player: Player, move: number): boolean {
  return getWinningMoves(playMove(board, player, move), player).length >= 2
}

function getForkMoves(board: Board, player: Player): number[] {
  return getLegalMoves(board).filter((move) => createsFork(board, player, move))
}

function blocksOpponentFork(board: Board, player: Player, move: number): boolean {
  const opponent = nextPlayer(player)
  if (getForkMoves(board, opponent).length === 0) return false
  return getForkMoves(playMove(board, player, move), opponent).length === 0
}

function blocksImmediateWin(board: Board, player: Player, move: number): boolean {
  return getWinningMoves(board, nextPlayer(player)).includes(move)
}

function playsOpeningCorner(board: Board, move: number): boolean {
  return board.every((cell) => cell === null) && isCorner(move)
}

function playsOppositeOwnOpeningCorner(board: Board, player: Player, move: number): boolean {
  const opponent = nextPlayer(player)
  if (board[CENTER] !== opponent) return false
  if (countMarks(board, player) !== 1 || countMarks(board, opponent) !== 1) return false

  return CORNERS.some((corner) => board[corner] === player && OPPOSITE_CORNER[corner] === move)
}

function playsOppositeOpponentCorner(board: Board, player: Player, move: number): boolean {
  const opponent = nextPlayer(player)
  return CORNERS.some((corner) => board[corner] === opponent && OPPOSITE_CORNER[corner] === move)
}

function moveStrategyScore(board: Board, player: Player, move: number): number {
  if (getWinningMoves(board, player).includes(move)) return 800
  if (blocksImmediateWin(board, player, move)) return 700
  if (createsFork(board, player, move)) return 600
  if (blocksOpponentFork(board, player, move)) return 500
  if (playsOpeningCorner(board, move)) return 450
  if (move === CENTER) return 400
  if (playsOppositeOwnOpeningCorner(board, player, move)) return 350
  if (playsOppositeOpponentCorner(board, player, move)) return 300
  if (isCorner(move)) return 200
  return 100
}

function terminalWinChance(outcome: Exclude<Outcome, null>): number {
  if (outcome === AI_PLAYER) return 1
  return 0
}

function isBetterCandidate(
  playerToMove: Player,
  candidateMove: number,
  candidateScore: number,
  candidateStrategyScore: number,
  candidateWinChance: number,
  bestMove: number | null,
  bestScore: number,
  bestStrategyScore: number,
  bestWinChance: number,
): boolean {
  if (bestMove === null) return true

  if (playerToMove === AI_PLAYER) {
    if (candidateScore !== bestScore) return candidateScore > bestScore
  } else {
    if (candidateScore !== bestScore) return candidateScore < bestScore
  }

  if (candidateStrategyScore !== bestStrategyScore) {
    return candidateStrategyScore > bestStrategyScore
  }

  if (candidateWinChance !== bestWinChance) {
    return playerToMove === AI_PLAYER
      ? candidateWinChance > bestWinChance
      : candidateWinChance < bestWinChance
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
  let bestStrategyScore = -Infinity
  let bestWinChance = isAiTurn ? -Infinity : Infinity
  let randomReplyWinChance = 0

  for (const move of getLegalMoves(board)) {
    const nextBoard = cloneBoard(board)
    nextBoard[move] = playerToMove as Cell

    const child = buildSolvedNode(nextBoard, nextPlayer(playerToMove), depth + 1, cache)
    const edge: MoveEdge = { move, key: child.key, score: child.score, pruned: false }

    node.children.push(edge)
    randomReplyWinChance += child.winChance

    const strategyScore = moveStrategyScore(board, playerToMove, move)

    if (
      isBetterCandidate(
        playerToMove,
        move,
        child.score,
        strategyScore,
        child.winChance,
        bestMove,
        bestScore,
        bestStrategyScore,
        bestWinChance,
      )
    ) {
      bestMove = move
      bestScore = child.score
      bestStrategyScore = strategyScore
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
