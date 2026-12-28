import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { GamePage } from './pages/GamePage';
import { JoinPage } from './pages/JoinPage';
import { LeaderboardPage } from './pages/LeaderboardPage';

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<GamePage />} />
        <Route path="join/:code?" element={<JoinPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
