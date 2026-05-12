export type Player = 'X' | 'O'
export type Cell = Player | null
export type Outcome = Player | 'draw' | null
export type Board = [Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell]
export type StateKey = string
