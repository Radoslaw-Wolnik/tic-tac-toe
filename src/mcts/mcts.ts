import { cloneBoard, getWinner } from '../game/evaluate'
import type { Board, Cell, Player } from '../types'

export interface MctsResult {
  move: number
  visits: number
  wins: number
  draws: number
  losses: number
  winRate: number       // (wins + 0.5*draws) / visits
  confidence: number    // 0-1 normalised across all moves
}

interface MctsNode {
  board: Board
  playerToMove: Player
  move: number | null  // move that led here (null = root)
  visits: number
  wins: number         // wins for the player who just moved (from parent's perspective)
  draws: number
  children: MctsNode[]
  untriedMoves: number[]
  parent: MctsNode | null
}

function getEmptyMoves(board: Board): number[] {
  return board.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1)
}

function makeNode(board: Board, playerToMove: Player, move: number | null, parent: MctsNode | null): MctsNode {
  return {
    board: cloneBoard(board),
    playerToMove,
    move,
    visits: 0,
    wins: 0,
    draws: 0,
    children: [],
    untriedMoves: getEmptyMoves(board),
    parent,
  }
}

/** UCB1 selection score — higher = more promising to explore */
function ucb1(node: MctsNode, parentVisits: number, explorationC = 1.41): number {
  if (node.visits === 0) return Infinity
  const exploitation = node.wins / node.visits
  const exploration = explorationC * Math.sqrt(Math.log(parentVisits) / node.visits)
  return exploitation + exploration
}

function selectChild(node: MctsNode): MctsNode {
  return node.children.reduce((best, child) =>
    ucb1(child, node.visits) > ucb1(best, node.visits) ? child : best,
  )
}

/** Random playout from a position, returns outcome relative to startingPlayer */
function simulate(board: Board, playerToMove: Player, startingPlayer: Player): 'win' | 'draw' | 'loss' {
  const b = cloneBoard(board)
  let current: Player = playerToMove

  while (true) {
    const outcome = getWinner(b)
    if (outcome !== null) {
      if (outcome === 'draw') return 'draw'
      return outcome === startingPlayer ? 'win' : 'loss'
    }
    const empty = getEmptyMoves(b)
    if (empty.length === 0) return 'draw'
    const move = empty[Math.floor(Math.random() * empty.length)]
    b[move] = current as Cell
    current = current === 'X' ? 'O' : 'X'
  }
}

function backpropagate(node: MctsNode, result: 'win' | 'draw' | 'loss', startingPlayer: Player) {
  let current: MctsNode | null = node
  while (current !== null) {
    current.visits++
    // A win for startingPlayer means a win score for all nodes on the path
    if (result === 'win') current.wins++
    if (result === 'draw') current.draws++
    current = current.parent
  }
}

/**
 * Run MCTS for a given number of simulations from the given board state.
 * Returns per-move statistics for all legal moves from that position.
 */
export function runMcts(
  board: Board,
  playerToMove: Player,
  simulations = 2000,
): MctsResult[] {
  const root = makeNode(board, playerToMove, null, null)

  for (let i = 0; i < simulations; i++) {
    // 1. Selection — walk down to a node with untried moves or terminal
    let node = root
    while (node.untriedMoves.length === 0 && node.children.length > 0) {
      node = selectChild(node)
    }

    // 2. Expansion — try one untried move
    const outcome = getWinner(node.board)
    if (outcome === null && node.untriedMoves.length > 0) {
      const moveIdx = Math.floor(Math.random() * node.untriedMoves.length)
      const move = node.untriedMoves.splice(moveIdx, 1)[0]
      const nextBoard = cloneBoard(node.board)
      nextBoard[move] = node.playerToMove as Cell
      const nextPlayer: Player = node.playerToMove === 'X' ? 'O' : 'X'
      const child = makeNode(nextBoard, nextPlayer, move, node)
      node.children.push(child)
      node = child
    }

    // 3. Simulation
    const terminalOutcome = getWinner(node.board)
    let simResult: 'win' | 'draw' | 'loss'
    if (terminalOutcome !== null) {
      simResult = terminalOutcome === 'draw' ? 'draw' : terminalOutcome === playerToMove ? 'win' : 'loss'
    } else {
      simResult = simulate(node.board, node.playerToMove, playerToMove)
    }

    // 4. Backpropagation
    backpropagate(node, simResult, playerToMove)
  }

  // Aggregate per-move stats from root's direct children
  const moveStats = new Map<number, MctsNode>()
  for (const child of root.children) {
    if (child.move !== null) moveStats.set(child.move, child)
  }

  // Also include moves that were never explored (zero visits)
  const allMoves = getEmptyMoves(board)
  const results: MctsResult[] = allMoves.map((move) => {
    const child = moveStats.get(move)
    if (!child || child.visits === 0) {
      return { move, visits: 0, wins: 0, draws: 0, losses: 0, winRate: 0, confidence: 0 }
    }
    const losses = child.visits - child.wins - child.draws
    const winRate = (child.wins + child.draws * 0.5) / child.visits
    return { move, visits: child.visits, wins: child.wins, draws: child.draws, losses, winRate, confidence: 0 }
  })

  // Normalise confidence across moves
  const maxVisits = Math.max(...results.map((r) => r.visits), 1)
  for (const r of results) {
    r.confidence = r.visits / maxVisits
  }

  return results.sort((a, b) => b.winRate - a.winRate)
}
