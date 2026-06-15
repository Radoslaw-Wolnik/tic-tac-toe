import type { Board, Outcome, Player, StateKey } from './game'

export interface MoveEdge {
  move: number
  key: StateKey
  score: number
  pruned: boolean        // was this edge pruned by alpha-beta?
}

export interface GameNode {
  key: StateKey
  board: Board
  playerToMove: Player
  outcome: Outcome
  score: number
  winChance: number
  depth: number
  children: MoveEdge[]
  bestMove: number | null
  // alpha-beta window at the time this node was evaluated
  alpha: number
  beta: number
  pruningCutoff: boolean  // did this node trigger a cutoff in its parent?
}

export interface GameGraph {
  rootKey: StateKey
  nodes: Map<StateKey, GameNode>
}
