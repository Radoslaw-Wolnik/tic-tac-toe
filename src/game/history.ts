import type { Player } from '../types'

const HUMAN_PLAYER: Player = 'X'

/** Return the position before the human's most recent move. */
export function getUndoTargetIndex(
  historyIndex: number,
  startingPlayer: Player,
  turn: Player,
): number | null {
  const firstHumanTurnIndex = startingPlayer === HUMAN_PLAYER ? 0 : 1
  const movesToUndo = turn === HUMAN_PLAYER ? 2 : 1
  const targetIndex = historyIndex - movesToUndo

  return targetIndex >= firstHumanTurnIndex ? targetIndex : null
}

