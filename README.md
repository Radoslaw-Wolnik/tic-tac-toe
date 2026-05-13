# Tic-Tac-Toe · Algorithm Explorer

A small, silly project that turned into a surprisingly good excuse to explore some genuinely interesting ideas in computer science: game trees, graph theory, search algorithms, and how to visualise all of it interactively.

The game itself is trivial. The point is watching the algorithms work.

---

## What it does

You play Tic-Tac-Toe against a perfect AI. The AI never makes a mistake — it is mathematically impossible to beat it. What makes this interesting is that you can watch *how* it thinks: the right panel shows the entire game graph it computed before you made your first move, with the best continuation highlighted as you play.

There is also a second mode (MCTS tab) that runs a completely different algorithm — Monte Carlo Tree Search — on every move and shows you how its probabilistic estimates compare to the minimax certainty.

**Controls:**
- Click a cell to play. The AI responds immediately (with a brief thinking animation).
- `↩` Undo / Redo buttons in the top-right of the board let you step back and explore different lines.
- Click the dimmed board at the end of a game to restart instantly.
- Drag and scroll in the graph panel to explore the decision tree.

---

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
```

---

## The algorithms

### Minimax

Minimax is the foundation. Before the first move is made, the game builds a complete map of every possible game — all ~255,000 reachable positions in Tic-Tac-Toe. Each position gets a score:

| Result | Score |
|--------|-------|
| AI wins | positive (higher = faster win) |
| Human wins | negative (lower = faster win for human) |
| Draw | 0 |

The AI (O) always picks the move that **maximises** the score. The human (X) is assumed to always pick the move that **minimises** it. Scores propagate back up the tree from terminal positions to the root.

Because every position is evaluated before the game starts, the AI never actually "thinks" during play — it just looks up the answer. The thinking animation is illustrative, not computational.

The code lives in `src/game/buildGraph.ts`.

### Alpha-beta pruning

Minimax is correct but wasteful. Once you know a position scores +7, there's no point evaluating a branch that your opponent would never let you reach because they already have a line that scores −3. Alpha-beta pruning formalises this intuition.

Two values are tracked through the search:
- **α (alpha):** the best score the maximising player (AI) is *guaranteed* to achieve from this point
- **β (beta):** the best score the minimising player (human) is *guaranteed* to achieve from this point

When β ≤ α, the current branch can never improve on what's already been found. It gets *pruned* — skipped entirely. The result is identical to full minimax but typically searches far fewer nodes.

In this project, pruned edges are recorded on each node (you can inspect α and β values by clicking any node in the graph). The AI's thinking animation only cycles through *non-pruned* candidate moves.

### Directed Acyclic Graph (DAG) — not a tree

A naive game tree would represent duplicate board positions multiple times. The board:

```
X | · | ·
· | O | ·
· | · | ·
```

can be reached by playing X top-left then O centre, *or* by playing X top-left in a different sequence. A tree stores both. A DAG stores it once, with multiple edges pointing to the same node.

Tic-Tac-Toe has ~255,000 reachable positions but only ~5,477 *unique* board states. The DAG exploits this: each unique state is a node, and multiple parent nodes can share the same child. This is more memory-efficient, more mathematically accurate, and much closer to how real game engines work.

The graph panel shows this structure. Nodes with multiple incoming edges are shared states.

### Monte Carlo Tree Search (MCTS)

MCTS is a fundamentally different approach. Instead of computing the exact value of every position, it runs thousands of random simulations (*playouts*) and estimates win probability statistically.

Each simulation:
1. **Selects** a promising node using UCB1 (a formula balancing exploration vs exploitation)
2. **Expands** one untried move
3. **Simulates** a random game from that point to completion
4. **Backpropagates** the result up the tree

With enough simulations, MCTS converges toward the optimal play — but it's never as certain as minimax for a game this small. The interesting comparison is watching where MCTS's win-rate estimates agree with minimax scores, and where they diverge (usually in positions with many roughly-equal moves).

You can adjust the simulation count (500–6000) in the MCTS tab. Higher counts = more accurate estimates = more computation.

MCTS is most valuable for games too large for minimax (Chess, Go). Here it's shown as a contrast: same goal, completely different method.

---

## Code structure

The project is split into three clear layers:

**`src/game/`** — pure game logic, no React. `buildGraph.ts` runs minimax with alpha-beta and produces the full DAG. `evaluate.ts` handles board utilities and winner detection. `useTicTacToe.tsx` is a React context that manages game state — moves, turn, history, AI animation timers.

**`src/dag/`** — DAG visualisation logic, also mostly pure functions. `layout.ts` computes x/y positions for nodes using a layered approach. `bestPath.ts` traces the optimal line from any root. `usePanZoom.ts` is a reusable hook for pan and zoom interactions with a non-passive wheel listener to prevent page scroll.

**`src/mcts/`** — the MCTS engine, completely independent of the game logic. It accepts a board and player and returns per-move statistics.

**`src/components/`** — React components. `Board.tsx` is the playable board. `dag/DagExplorer.tsx` is the visualiser shell that composes edges, nodes, and pan/zoom. `dag/MctsPanel.tsx` shows MCTS results.

---

## Performance notes

### Why the graph stays fast

**`useMemo` for expensive computations.** The DAG layout, position map, and best-path computation are all wrapped in `useMemo`. They only rerun when their inputs change — `buildDagLayout` when the graph changes (only when the starting player switches), `computeBestPath` when the current node changes (on each move). Without memoisation, these would rerun on every render, including pans and zooms.

```tsx
// This only recomputes when `root` or `graph` changes — not on pan/zoom
const { layouts, edges } = useMemo(
  () => buildDagLayout(root, graph),
  [graph, root]
)
```

**Memoised context value.** The game context wraps its value object in `useMemo`. Without this, every state change (even unrelated ones) would create a new object reference and trigger re-renders in all consumers. With it, only components that use the specific piece of state that changed will re-render.

**CSS hover instead of Framer Motion on graph nodes.** The graph can render 300–500 nodes. If each used Framer Motion's `whileHover`, that would register ~500 JavaScript pointer-event listeners. Instead, node hover is handled entirely in CSS (`.dag-node:hover { transform: scale(1.06) }`), which costs nothing at render time and runs on the compositor thread.

**Native wheel listener.** React's synthetic `onWheel` runs on a passive event listener in modern browsers, which means calling `e.preventDefault()` does nothing — the page scrolls anyway. The pan/zoom hook attaches a native listener with `{ passive: false }` so zooming the graph doesn't scroll the page.

---

## Why this project

Real minimax implementations are usually hidden inside engines with hundreds of thousands of lines of code. MCTS is similar. The goal here was to build the simplest possible version of both, make them visible, and let you compare them side by side on a problem small enough to hold in your head.

Tic-Tac-Toe is a solved game. The outcome of perfect play is always a draw. But the *process* of solving it — and the difference between two fundamentally different algorithms arriving at the same answer — is genuinely interesting.

---

## Built with

React · TypeScript · Tailwind CSS · Framer Motion · Vite


## ToDo
- the center should show the current board in the graph but not in the center but in the upper center - like 
```
------------------
i      here      i
i                i
i                i
i                i
------------------
```
- im not sure if the board icons shoudl become bigger in the graph view on hover, and if so then they should not cut the boarders but become bigger
- mby the lines for the graph view could be nicer and less tangled, the view coudl be improved
- the background for the graph is nice but it should move with the the graphs, mby a bigger gap between rows (now they are quite close to each other)
- ai thinking could be more visible (different colour or sth like that)
- the arrows svg to redo and undo move are not arrows
- some legend - description of what the numbers under the boards in the board graph mean, what is the score
