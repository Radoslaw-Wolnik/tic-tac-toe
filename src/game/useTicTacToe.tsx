import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { buildGameGraph, getNodeByState } from './buildGraph'
import { cloneBoard, createEmptyBoard, getWinner } from './evaluate'
import type { Board, GameGraph, GameNode, Outcome, Player } from '../types'

export type GameStatus = 'playing' | 'won' | 'draw'

/** When the AI is "thinking", which cell indices is it currently highlighting? */
export interface AiThinkingState {
  active: boolean
  considering: number[]   // all candidate moves being shown
  highlight: number | null // currently pulsing cell
}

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
  aiThinking: AiThinkingState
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

const AI_THINK_STEP_MS = 120   // how long each candidate cell is highlighted
const AI_THINK_PAUSE_MS = 180  // pause before placing the final move

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [startingPlayer, setStartingPlayerState] = useState<Player>('X')
  const [board, setBoard] = useState<Board>(createEmptyBoard())
  const [turn, setTurn] = useState<Player>(startingPlayer)
  const [history, setHistory] = useState<Board[]>([createEmptyBoard()])
  const [aiThinking, setAiThinking] = useState<AiThinkingState>({
    active: false,
    considering: [],
    highlight: null,
  })

  const thinkTimers = useRef<ReturnType<typeof setTimeout>[]>([])

  const graph = useMemo(() => buildGameGraph(startingPlayer), [startingPlayer])
  const treeNode = useMemo(() => getNodeByState(board, turn, graph.nodes), [board, turn, graph.nodes])
  const winner = useMemo(() => getWinner(board), [board])
  const status = useMemo(() => computeStatus(winner), [winner])
  const aiRecommendedMove = treeNode?.bestMove ?? null

  function clearThinkTimers() {
    thinkTimers.current.forEach(clearTimeout)
    thinkTimers.current = []
  }

  const reset = useCallback((nextStartingPlayer: Player = startingPlayer) => {
    clearThinkTimers()
    setAiThinking({ active: false, considering: [], highlight: null })
    setStartingPlayerState(nextStartingPlayer)
    const freshBoard = createEmptyBoard()
    setBoard(freshBoard)
    setTurn(nextStartingPlayer)
    setHistory([freshBoard])
  }, [startingPlayer])

  const setStartingPlayer = useCallback((player: Player) => { reset(player) }, [reset])

  /**
   * Animate AI "thinking" by cycling through candidate moves, then commit.
   * Candidates are sorted: best move last so the animation "settles" on it.
   */
  function animateAiThink(candidates: number[], bestMove: number, onDone: () => void) {
    clearThinkTimers()
    // Sort so best move is shown last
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

  const playMove = useCallback((index: number) => {
    if (aiThinking.active) return  // block during AI animation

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

      // Trigger AI thinking animation then commit
      const aiNode = getNodeByState(humanBoard, 'O', graph.nodes)
      const aiMove = aiNode?.bestMove ?? null
      const candidates = aiNode?.children.filter((e) => !e.pruned).map((e) => e.move) ?? []

      if (aiMove !== null) {
        animateAiThink(candidates, aiMove, () => {
          setBoard((prev) => {
            const aiBoard = cloneBoard(prev)
            aiBoard[aiMove] = 'O'
            setHistory((h) => [...h, aiBoard])
            setTurn('X')
            return aiBoard
          })
        })
      } else {
        setTurn('O')
      }

      return humanBoard
    })
  }, [graph.nodes, turn, aiThinking.active])

  // Handle AI-first mode (O moves first)
  useEffect(() => {
    if (status !== 'playing') return
    if (turn !== 'O') return
    if (aiThinking.active) return

    const node = getNodeByState(board, 'O', graph.nodes)
    const move = node?.bestMove ?? null
    if (move === null) return

    const candidates = node?.children.filter((e) => !e.pruned).map((e) => e.move) ?? []

    animateAiThink(candidates, move, () => {
      setBoard((prev) => {
        const nextBoard = cloneBoard(prev)
        nextBoard[move] = 'O'
        setHistory((h) => [...h, nextBoard])
        setTurn('X')
        return nextBoard
      })
    })
  }, [board, graph.nodes, status, turn])

  // Cleanup timers on unmount
  useEffect(() => () => { clearThinkTimers() }, [])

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
    aiThinking,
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
