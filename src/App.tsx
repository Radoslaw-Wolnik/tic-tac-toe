import { Board } from './components/Board'
import { DagExplorer } from './components/dag/DagExplorer'
import { GameProvider } from './game/useTicTacToe'

export default function App() {
  return (
    <GameProvider>
      {/* Full-viewport two-column layout — no scroll */}
      <div className="flex h-full flex-col p-3 gap-3 lg:flex-row">
        <Board />
        <DagExplorer />
      </div>
    </GameProvider>
  )
}
