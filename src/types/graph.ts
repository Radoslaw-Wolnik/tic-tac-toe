import type { Board, Outcome, Player, StateKey } from './game'

export interface MoveEdge {
  move: number
  key: StateKey
  score: number
}

export interface GameNode {
  key: StateKey
  board: Board
  playerToMove: Player
  outcome: Outcome
  score: number
  depth: number
  children: MoveEdge[]
  bestMove: number | null
}

export interface GameGraph {
  rootKey: StateKey
  nodes: Map<StateKey, GameNode>
}
