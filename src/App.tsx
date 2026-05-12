import { Board } from './components/Board'
import { DagExplorer } from './components/dag/DagExplorer'
import { StatusBar } from './components/StatusBar'
import { GameProvider } from './game/useTicTacToe'

export default function App() {
  return (
    <GameProvider>
      <main className="min-h-full px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6">
          <StatusBar />
          <div className="grid gap-6 lg:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
            <Board />
            <DagExplorer />
          </div>
        </div>
      </main>
    </GameProvider>
  )
}
