import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { TeacherGate } from './components/TeacherGate';
import { GamePage } from './pages/GamePage';
import { JoinPage } from './pages/JoinPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { TeachClassPage } from './pages/TeachClassPage';
import { TeachPage } from './pages/TeachPage';

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<GamePage />} />
        <Route path="join/:code?" element={<JoinPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="teach" element={<TeacherGate />}>
          <Route index element={<TeachPage />} />
          <Route path=":classId" element={<TeachClassPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
