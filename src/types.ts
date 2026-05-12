
export type Player = 'X' | 'O'
export type Cell = Player | null
export type Outcome = Player | 'draw' | null
export type Board = [Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell]
export type StateKey = string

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
