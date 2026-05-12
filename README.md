# Tic-Tac-Toe DAG Explorer

A modern **React + TypeScript** visualization of a perfectly solved Tic-Tac-Toe game using the **Minimax algorithm** and a **Directed Acyclic Graph (DAG)** representation of the game state space.

The project is designed as both:
- a playable game against a perfect AI,
- and an interactive algorithm explorer showing how decision trees / game graphs work internally.

---

## Features

- Perfect-play AI using **Minimax**
- Full game-state graph precomputed in memory
- DAG visualization with:
  - animated SVG connections,
  - highlighted best path,
  - pan & zoom support,
  - node inspection
- Human-first / AI-first switch
- Responsive modern UI
- Strict TypeScript typing
- TailwindCSS styling
- Modular architecture

---

## Why a DAG instead of a Tree?

A normal game tree duplicates identical board states reached through different move orders.

Example:
```
X in top-left → O center
```
and
```
O center → X top-left
```
can eventually produce the same board configuration.

Instead of storing duplicate branches, this project stores each unique state only once.
That makes the structure a **Directed Acyclic Graph (DAG)** rather than a pure tree.

This is:
- more memory efficient,
- more accurate mathematically,
- and much closer to how real game engines work.

---

## How the AI Works

The AI uses the **Minimax algorithm**. Every possible board state is recursively explored.
Each terminal position receives a score:

| Result    | Score    |
| --------- | -------- |
| AI Win    | Positive |
| Human Win | Negative |
| Draw      | 0        |

The algorithm then propagates scores upward:
- the AI chooses moves maximizing score,
- the human chooses moves minimizing score.

Because Tic-Tac-Toe is small, the entire graph is precomputed instantly at startup.
The AI therefore never loses and always responds instantly.

---

## Project Structure

```
src/
│
├── types/
│   ├── game.ts              ← Player, Cell, Board, Outcome, StateKey
│   ├── graph.ts             ← GameNode, GameGraph, MoveEdge
│   └── index.ts             ← re-exports everything
│
├── game/
│   ├── evaluate.ts          ← board utils, winner detection, scoring
│   ├── buildGraph.ts        ← minimax + DAG construction
│   └── useTicTacToe.tsx     ← React context + hook
│
├── dag/
│   ├── constants.ts         ← canvas dimensions, depth limit
│   ├── layout.ts            ← buildDagLayout() — pure, testable
│   ├── bestPath.ts          ← computeBestPath() — pure, testable
│   ├── scoreUtils.ts        ← display helpers for minimax scores
│   └── usePanZoom.ts        ← reusable pan/zoom interaction hook
│
├── components/
│   ├── dag/
│   │   ├── DagExplorer.tsx  ← thin orchestrator, composes the pieces
│   │   ├── DagEdges.tsx     ← SVG edge rendering
│   │   ├── DagNodes.tsx     ← node grid rendering
│   │   └── MiniBoard.tsx    ← 3×3 board thumbnail
│   ├── BoardCell.tsx        ← single interactive cell
│   ├── Board.tsx            ← playable game board
│   └── StatusBar.tsx        ← header with controls
│
├── App.tsx
├── main.tsx
└── index.css
```

---

## Architecture Decisions

### `types/` — split by concern

Types are split into `game.ts` (primitive game concepts) and `graph.ts` (graph data structures).
Everything is re-exported from `index.ts` so imports stay clean: `from '../types'`.

Adding a new game engine means adding a new types file — nothing shared gets touched.

### `dag/` — pure functions + one hook

All DAG logic that doesn't need React lives as pure functions:
- `layout.ts` — `buildDagLayout()` can be unit-tested with no React at all
- `bestPath.ts` — `computeBestPath()` same: just walks the graph
- `scoreUtils.ts` — display formatters, trivially testable

`usePanZoom.ts` is the one hook here. It's fully self-contained, which means any future
second visualizer (tree view, heatmap) gets pan/zoom for free.

### `components/dag/` — one responsibility each

`DagExplorer` is now a thin coordinator. It:
1. pulls data from context
2. runs `useMemo` for layout, positions, best path
3. runs `usePanZoom`
4. passes props down — no logic inside

`DagEdges` and `DagNodes` each receive only what they render. No threading of the
full `graph` object through layers.

### `dag/constants.ts` — no magic numbers

All canvas dimensions and depth limits live in one place.
Tuning `MAX_DEPTH` for a demo or changing `NODE_SIZE` is a one-line edit.

---

## Important Files

### `game/buildGraph.ts`
Responsible for:
- recursively generating all game states,
- building the DAG,
- computing minimax scores,
- selecting best moves.

### `game/evaluate.ts`
Contains:
- board utilities,
- winner detection,
- board serialization,
- scoring functions.

### `game/useTicTacToe.tsx`
Main game state manager. Handles turns, AI moves, board updates, resets, graph access.
Implemented as React Context + a typed hook.

### `components/dag/DagExplorer.tsx`
Thin orchestrator for the interactive graph visualizer.
Composes `DagEdges`, `DagNodes`, pan/zoom, and layout — no rendering logic of its own.

### `components/Board.tsx`
Main playable game board UI.

---

## Technologies Used

| Technology    | Purpose         |
| ------------- | --------------- |
| React         | UI framework    |
| TypeScript    | Type safety     |
| TailwindCSS   | Styling         |
| Framer Motion | Animations      |
| SVG           | Graph rendering |
| Vite          | Build tooling   |

---

## Running the Project

### 1. Install dependencies
```bash
npm install
```

### 2. Start development server
```bash
npm run dev
```

### 3. Open in browser
```
http://localhost:5173
```

---

## Building for Production

```bash
npm run build
```

---

## Future Improvements

Potential next steps:
- alpha-beta pruning visualisation
- move history timeline
- animated AI thinking
- graph clustering
- WebGL rendering for large games
- generalised engine for:
  - Connect Four
  - Checkers
  - Mancala
  - Shut the Box
- Monte Carlo Tree Search comparison

---

## Educational Value

This project demonstrates:
- recursive algorithms,
- graph theory,
- minimax search,
- memoization,
- state-space reduction,
- React architecture,
- SVG rendering,
- TypeScript typing patterns,
- interactive visualization techniques.

It is intentionally structured to be easy to extend into larger game-solving projects.

---

## License

```
MIT License
Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
