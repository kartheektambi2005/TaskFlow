import { BoardProvider } from './state/BoardProvider';
import { Board } from './components/Board/Board';
import { Toolbar } from './components/Toolbar/Toolbar';
import styles from './App.module.css';

export default function App() {
  return (
    <BoardProvider>
      <div className={styles.app}>
        <Toolbar />
        <main className={styles.main}>
          <Board />
        </main>
      </div>
    </BoardProvider>
  );
}
