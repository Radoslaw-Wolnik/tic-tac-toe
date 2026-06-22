import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getUndoTargetIndex } from '../src/game/history'

describe('getUndoTargetIndex', () => {
  it('undoes a human and AI move when the human starts', () => {
    assert.equal(getUndoTargetIndex(2, 'X', 'X'), 0)
  })

  it('undoes a human and AI move while keeping the AI opening move', () => {
    assert.equal(getUndoTargetIndex(3, 'O', 'X'), 1)
  })

  it('undoes only the human move when that move ended the game', () => {
    assert.equal(getUndoTargetIndex(1, 'X', 'O'), 0)
    assert.equal(getUndoTargetIndex(2, 'O', 'O'), 1)
  })

  it('does not undo before the human has made a move', () => {
    assert.equal(getUndoTargetIndex(0, 'X', 'X'), null)
    assert.equal(getUndoTargetIndex(1, 'O', 'X'), null)
  })
})
