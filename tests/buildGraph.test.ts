import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildGameGraph, getNodeByState } from '../src/game/buildGraph'
import type { Board, Player } from '../src/types'

function board(cells: Board): Board {
  return cells
}

function expectBestMove(cells: Board, player: Player, expectedMove: number, startingPlayer: Player) {
  const graph = buildGameGraph(startingPlayer)
  const node = getNodeByState(cells, player, graph.nodes)

  assert.ok(node, 'expected the board to exist in the solved graph')
  assert.equal(node.bestMove, expectedMove)
}

describe('buildGameGraph', () => {
  it('solves every cached board exactly', () => {
    for (const starter of ['X', 'O'] as const) {
      const graph = buildGameGraph(starter)

      for (const node of graph.nodes.values()) {
        if (node.outcome !== null) continue

        const childScores = node.children.map((edge) => {
          const child = graph.nodes.get(edge.key)
          assert.ok(child, `missing child node for ${edge.key}`)
          return child.score
        })
        const expectedScore = node.playerToMove === 'O'
          ? Math.max(...childScores)
          : Math.min(...childScores)

        assert.equal(node.score, expectedScore, node.key)

        const bestEdge = node.children.find((edge) => edge.move === node.bestMove)
        assert.ok(bestEdge, `missing best edge for ${node.key}`)

        const bestChild = graph.nodes.get(bestEdge.key)
        assert.ok(bestChild, `missing best child for ${bestEdge.key}`)
        assert.equal(bestChild.score, expectedScore, node.key)
      }
    }
  })

  it('opens from a corner when going first', () => {
    const graph = buildGameGraph('O')
    const root = graph.nodes.get(graph.rootKey)

    assert.ok(root)
    assert.equal(root.score, 0)
    assert.equal(root.bestMove, 0)
  })

  it('takes the opposite corner after the opponent answers a corner with center', () => {
    const cases: Array<{ firstCorner: number; oppositeCorner: number; cells: Board }> = [
      { firstCorner: 0, oppositeCorner: 8, cells: board(['O', null, null, null, 'X', null, null, null, null]) },
      { firstCorner: 2, oppositeCorner: 6, cells: board([null, null, 'O', null, 'X', null, null, null, null]) },
      { firstCorner: 6, oppositeCorner: 2, cells: board([null, null, null, null, 'X', null, 'O', null, null]) },
      { firstCorner: 8, oppositeCorner: 0, cells: board([null, null, null, null, 'X', null, null, null, 'O']) },
    ]

    for (const { cells, firstCorner, oppositeCorner } of cases) {
      const graph = buildGameGraph('O')
      const node = getNodeByState(cells, 'O', graph.nodes)

      assert.ok(node, `missing node for opening corner ${firstCorner}`)
      assert.equal(node.score, 0)
      assert.equal(node.bestMove, oppositeCorner)
    }
  })

  it('still takes immediate wins before opening-shape preferences', () => {
    expectBestMove(
      board(['O', 'O', null, 'X', 'X', null, null, null, 'X']),
      'O',
      2,
      'X',
    )
  })

  it('blocks an immediate loss before opening-shape preferences', () => {
    expectBestMove(
      board(['X', 'X', null, 'O', null, null, null, null, null]),
      'O',
      2,
      'X',
    )
  })

  it('uses an edge to defuse opposite-corner fork traps', () => {
    const graph = buildGameGraph('X')
    const node = getNodeByState(board(['X', null, null, null, 'O', null, null, null, 'X']), 'O', graph.nodes)

    assert.ok(node)
    assert.equal(node.score, 0)
    assert.ok([1, 3, 5, 7].includes(node.bestMove ?? -1))
  })
})
