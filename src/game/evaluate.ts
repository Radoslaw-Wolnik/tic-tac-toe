import type { Board, Cell, Outcome, Player, StateKey } from '../types'

export const WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function createEmptyBoard(): Board {
  return [null, null, null, null, null, null, null, null, null]
}

export function boardToKey(board: Board): string {
  return board.map((cell) => cell ?? '-').join('')
}

export function stateToKey(board: Board, playerToMove: Player): StateKey {
  return `${boardToKey(board)}|${playerToMove}`
}

export function keyToBoard(key: string): Board {
  const chars = key.split('')
  if (chars.length !== 9) throw new Error(`Invalid board key: ${key}`)
  const cells = chars.map((char) => (char === '-' ? null : (char as Cell)))
  return [cells[0], cells[1], cells[2], cells[3], cells[4], cells[5], cells[6], cells[7], cells[8]]
}

export function cloneBoard(board: Board): Board {
  return [board[0], board[1], board[2], board[3], board[4], board[5], board[6], board[7], board[8]]
}

export function getWinner(board: Board): Outcome {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  }
  return board.every((cell) => cell !== null) ? 'draw' : null
}

export function scoreOutcome(outcome: Outcome, depth: number): number {
  if (outcome === 'O') return 10 - depth
  if (outcome === 'X') return depth - 10
  return 0
}
