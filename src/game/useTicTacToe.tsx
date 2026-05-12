import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { buildGameGraph, getNodeByState } from './buildGraph'
import { cloneBoard, createEmptyBoard, getWinner } from './evaluate'
import type { Board, GameGraph, GameNode, Outcome, Player } from '../types'

type GameStatus = 'playing' | 'won' | 'draw'

interface GameState {
  board: Board
  human: Player
  ai: Player
  startingPlayer: Player
  turn: Player
  status: GameStatus
  winner: Outcome
  history: Board[]
  treeNode: GameNode | null
  aiRecommendedMove: number | null
  graph: GameGraph
}

interface GameContextValue extends GameState {
  playMove: (index: number) => void
  reset: (startingPlayer?: Player) => void
  setStartingPlayer: (player: Player) => void
}

const GameContext = createContext<GameContextValue | null>(null)

function computeStatus(winner: Outcome): GameStatus {
  if (winner === null) return 'playing'
  return winner === 'draw' ? 'draw' : 'won'
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [startingPlayer, setStartingPlayerState] = useState<Player>('X')
  const [board, setBoard] = useState<Board>(createEmptyBoard())
  const [turn, setTurn] = useState<Player>(startingPlayer)
  const [history, setHistory] = useState<Board[]>([createEmptyBoard()])

  const graph = useMemo(() => buildGameGraph(startingPlayer), [startingPlayer])
  const treeNode = useMemo(() => getNodeByState(board, turn, graph.nodes), [board, turn, graph.nodes])
  const winner = useMemo(() => getWinner(board), [board])
  const status = useMemo(() => computeStatus(winner), [winner])
  const aiRecommendedMove = treeNode?.bestMove ?? null

  const reset = useCallback((nextStartingPlayer: Player = startingPlayer) => {
    setStartingPlayerState(nextStartingPlayer)
    const freshBoard = createEmptyBoard()
    setBoard(freshBoard)
    setTurn(nextStartingPlayer)
    setHistory([freshBoard])
  }, [startingPlayer])

  const setStartingPlayer = useCallback((player: Player) => {
    reset(player)
  }, [reset])

  const playMove = useCallback((index: number) => {
    setBoard((previousBoard) => {
      const currentWinner = getWinner(previousBoard)
      if (currentWinner !== null || previousBoard[index] !== null || turn !== 'X') return previousBoard

      const humanBoard = cloneBoard(previousBoard)
      humanBoard[index] = 'X'
      setHistory((prev) => [...prev, humanBoard])

      const humanOutcome = getWinner(humanBoard)
      if (humanOutcome !== null) {
        setTurn('X')
        return humanBoard
      }

      const aiNode = getNodeByState(humanBoard, 'O', graph.nodes)
      const aiMove = aiNode?.bestMove ?? null

      if (aiMove === null) {
        setTurn('O')
        return humanBoard
      }

      const aiBoard = cloneBoard(humanBoard)
      aiBoard[aiMove] = 'O'
      setHistory((prev) => [...prev, aiBoard])
      setTurn('X')
      return aiBoard
    })
  }, [graph.nodes, turn])

  useEffect(() => {
    if (status !== 'playing') return
    if (turn !== 'O') return

    const node = getNodeByState(board, 'O', graph.nodes)
    const move = node?.bestMove ?? null
    if (move === null) return

    const nextBoard = cloneBoard(board)
    nextBoard[move] = 'O'
    setBoard(nextBoard)
    setHistory((prev) => [...prev, nextBoard])
    setTurn('X')
  }, [board, graph.nodes, status, turn])

  const value: GameContextValue = {
    board,
    human: 'X',
    ai: 'O',
    startingPlayer,
    turn,
    status,
    winner,
    history,
    treeNode,
    aiRecommendedMove,
    graph,
    playMove,
    reset,
    setStartingPlayer,
  }

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useTicTacToe() {
  const context = useContext(GameContext)
  if (!context) throw new Error('useTicTacToe must be used inside GameProvider')
  return context
}
