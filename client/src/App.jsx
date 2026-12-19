import { Navigate, Route, Routes } from "react-router-dom";
import AuthSessionSync from "./components/AuthSessionSync";
import AdminPage from "./pages/AdminPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import LeaderboardPage from "./pages/LeaderboardPage";
import RoomPage from "./pages/RoomPage";
import SdeSheetPage from "./pages/SdeSheetPage";
import SolveQuestionPage from "./pages/SolveQuestionPage";

function App() {
  return (
    <>
      <AuthSessionSync />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/dashboard/:userId" element={<DashboardPage />} />
        <Route path="/sde-sheet" element={<SdeSheetPage />} />
        <Route path="/solve/:questionId" element={<SolveQuestionPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/room/:roomId" element={<RoomPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
