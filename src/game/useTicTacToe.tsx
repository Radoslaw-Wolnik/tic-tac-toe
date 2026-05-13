import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { buildGameGraph, getNodeByState } from './buildGraph'
import { cloneBoard, createEmptyBoard, getWinner } from './evaluate'
import type { Board, GameGraph, GameNode, Outcome, Player } from '../types'

export type GameStatus = 'playing' | 'won' | 'draw'

export interface AiThinkingState {
  active: boolean
  considering: number[]
  highlight: number | null
}

interface GameState {
  board: Board
  human: Player
  ai: Player
  startingPlayer: Player
  turn: Player
  status: GameStatus
  winner: Outcome
  /** Full move history — index 0 is always the empty board */
  history: Board[]
  /** Which index in history we're currently viewing */
  historyIndex: number
  canUndo: boolean
  canRedo: boolean
  treeNode: GameNode | null
  aiRecommendedMove: number | null
  aiThinking: AiThinkingState
  graph: GameGraph
}

interface GameContextValue extends GameState {
  playMove: (index: number) => void
  undo: () => void
  redo: () => void
  reset: (startingPlayer?: Player) => void
  setStartingPlayer: (player: Player) => void
}

const GameContext = createContext<GameContextValue | null>(null)

function computeStatus(winner: Outcome): GameStatus {
  if (winner === null) return 'playing'
  return winner === 'draw' ? 'draw' : 'won'
}

const AI_THINK_STEP_MS  = 110
const AI_THINK_PAUSE_MS = 160

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [startingPlayer, setStartingPlayerState] = useState<Player>('X')
  // Full branching history for undo/redo
  const [history, setHistory]           = useState<Board[]>([createEmptyBoard()])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [aiThinking, setAiThinking]     = useState<AiThinkingState>({ active: false, considering: [], highlight: null })
  const thinkTimers = useRef<ReturnType<typeof setTimeout>[]>([])

  // Derive everything from history[historyIndex]
  const board = history[historyIndex]

  // Turn is determined by how many moves have been made from the start
  // startingPlayer made move 0, opposite made move 1, etc.
  const movesFromStart = historyIndex
  const turn: Player = movesFromStart % 2 === 0 ? startingPlayer : (startingPlayer === 'X' ? 'O' : 'X')

  const graph    = useMemo(() => buildGameGraph(startingPlayer), [startingPlayer])
  const treeNode = useMemo(() => getNodeByState(board, turn, graph.nodes), [board, turn, graph.nodes])
  const winner   = useMemo(() => getWinner(board), [board])
  const status   = useMemo(() => computeStatus(winner), [winner])
  const aiRecommendedMove = treeNode?.bestMove ?? null

  // Undo goes back 2 steps (one AI + one human move) so it's always the human's turn
  // Special case: if AI goes first, 1 step is enough
  const canUndo = !aiThinking.active && historyIndex >= (startingPlayer === 'X' ? 2 : 1)
  // Redo is available when we're not at the tip of history
  const canRedo = !aiThinking.active && historyIndex < history.length - 1

  function clearThinkTimers() {
    thinkTimers.current.forEach(clearTimeout)
    thinkTimers.current = []
  }

  const reset = useCallback((nextStartingPlayer: Player = startingPlayer) => {
    clearThinkTimers()
    setAiThinking({ active: false, considering: [], highlight: null })
    setStartingPlayerState(nextStartingPlayer)
    const fresh = createEmptyBoard()
    setHistory([fresh])
    setHistoryIndex(0)
  }, [startingPlayer])

  const setStartingPlayer = useCallback((player: Player) => { reset(player) }, [reset])

  const undo = useCallback(() => {
    if (!canUndo) return
    clearThinkTimers()
    setAiThinking({ active: false, considering: [], highlight: null })
    // Step back 2 (human + AI pair), or 1 if AI goes first
    const steps = startingPlayer === 'X' ? 2 : 1
    setHistoryIndex((i) => Math.max(0, i - steps))
  }, [canUndo, startingPlayer])

  const redo = useCallback(() => {
    if (!canRedo) return
    clearThinkTimers()
    setAiThinking({ active: false, considering: [], highlight: null })
    const steps = startingPlayer === 'X' ? 2 : 1
    setHistoryIndex((i) => Math.min(history.length - 1, i + steps))
  }, [canRedo, history.length, startingPlayer])

  function animateAiThink(candidates: number[], bestMove: number, onDone: () => void) {
    clearThinkTimers()
    const ordered = [...candidates.filter((m) => m !== bestMove), bestMove]
    setAiThinking({ active: true, considering: ordered, highlight: ordered[0] ?? null })

    ordered.forEach((move, i) => {
      const t = setTimeout(() => {
        setAiThinking({ active: true, considering: ordered, highlight: move })
      }, i * AI_THINK_STEP_MS)
      thinkTimers.current.push(t)
    })

    const finalT = setTimeout(() => {
      setAiThinking({ active: false, considering: [], highlight: null })
      onDone()
    }, ordered.length * AI_THINK_STEP_MS + AI_THINK_PAUSE_MS)
    thinkTimers.current.push(finalT)
  }

  /** Push a new board state, discarding any redo history ahead of current index */
  function pushBoard(newBoard: Board) {
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), newBoard])
    setHistoryIndex((i) => i + 1)
  }

  const playMove = useCallback((index: number) => {
    if (aiThinking.active) return
    const currentWinner = getWinner(board)
    if (currentWinner !== null || board[index] !== null || turn !== 'X') return

    const humanBoard = cloneBoard(board)
    humanBoard[index] = 'X'
    pushBoard(humanBoard)

    if (getWinner(humanBoard) !== null) return   // game over

    const aiNode = getNodeByState(humanBoard, 'O', graph.nodes)
    const aiMove = aiNode?.bestMove ?? null
    const candidates = aiNode?.children.filter((e) => !e.pruned).map((e) => e.move) ?? []

    if (aiMove !== null) {
      animateAiThink(candidates, aiMove, () => {
        const aiBoard = cloneBoard(humanBoard)
        aiBoard[aiMove] = 'O'
        setHistory((prev) => {
          const tip = [...prev.slice(0, historyIndex + 2), aiBoard]
          return tip
        })
        setHistoryIndex((i) => i + 1)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, turn, graph.nodes, aiThinking.active, historyIndex])

  // AI-first mode
  useEffect(() => {
    if (status !== 'playing') return
    if (turn !== 'O') return
    if (aiThinking.active) return

    const node = getNodeByState(board, 'O', graph.nodes)
    const move = node?.bestMove ?? null
    if (move === null) return

    const candidates = node?.children.filter((e) => !e.pruned).map((e) => e.move) ?? []

    animateAiThink(candidates, move, () => {
      const nextBoard = cloneBoard(board)
      nextBoard[move] = 'O'
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), nextBoard])
      setHistoryIndex((i) => i + 1)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, graph.nodes, status, turn])

  useEffect(() => () => { clearThinkTimers() }, [])

  const value: GameContextValue = useMemo(() => ({
    board, human: 'X' as const, ai: 'O' as const,
    startingPlayer, turn, status, winner,
    history, historyIndex, canUndo, canRedo,
    treeNode, aiRecommendedMove, aiThinking, graph,
    playMove, undo, redo, reset, setStartingPlayer,
  }), [
    board, startingPlayer, turn, status, winner,
    history, historyIndex, canUndo, canRedo,
    treeNode, aiRecommendedMove, aiThinking, graph,
    playMove, undo, redo, reset, setStartingPlayer,
  ])

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useTicTacToe() {
  const context = useContext(GameContext)
  if (!context) throw new Error('useTicTacToe must be used inside GameProvider')
  return context
}
