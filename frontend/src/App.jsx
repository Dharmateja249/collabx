import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/layout/Layout';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/Dashboard';
import Hackathons from './pages/hackathons/Hackathons';
import HackathonDetail from './pages/hackathons/HackathonDetail';
import Teams from './pages/teams/Teams';
import TeamDetail from './pages/teams/TeamDetail';
import Matchmaking from './pages/Matchmaking';
import Portfolio from './pages/profile/Portfolio';
import Workspace from './pages/Workspace';
import Invitations from './pages/Invitations';

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login"    element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard"    element={<Dashboard />} />
              <Route path="hackathons"   element={<Hackathons />} />
              <Route path="hackathons/:id" element={<HackathonDetail />} />
              <Route path="teams"        element={<Teams />} />
              <Route path="teams/:id"    element={<TeamDetail />} />
              <Route path="matchmaking" element={<Matchmaking />} />
              <Route path="recommend" element={<Navigate to="/matchmaking" replace />} />
              <Route path="portfolio"    element={<Portfolio />} />
              <Route path="leaderboard" element={<Navigate to="/dashboard" replace />} />
              <Route path="workspace"    element={<Workspace />} />
              <Route path="showcase" element={<Navigate to="/portfolio?tab=projects" replace />} />
              <Route path="ideas" element={<Navigate to="/dashboard" replace />} />
              <Route path="ai-team" element={<Navigate to="/matchmaking" replace />} />
              <Route path="skill-gap" element={<Navigate to="/matchmaking" replace />} />
              <Route path="invitations" element={<Invitations />} />
              <Route path="tasks" element={<Navigate to="/workspace" replace />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;