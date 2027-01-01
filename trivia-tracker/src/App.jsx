import { useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { getActiveSession, isReturningEditor } from './lib/repository';
import Landing from './pages/Landing';
import SessionCreate from './pages/SessionCreate';
import Home from './pages/Home';
import LiveScoring from './pages/LiveScoring';
import Deduction from './pages/Deduction';
import Leaderboard from './pages/Leaderboard';
import AuditTrail from './pages/AuditTrail';
import Join from './pages/Join';
import ManageTeams from './pages/ManageTeams';
import Watch from './pages/Watch';
import DisplayMode from './pages/DisplayMode';
import FinalResults from './pages/FinalResults';
import PastSessions from './pages/PastSessions';

function Entry() {
  // FR-M24/M25 — skip the landing choice for a returning editor with an active session.
  return isReturningEditor() ? <Navigate to="/home" replace /> : <Landing />;
}

// Every screen opens at the top (UX-M39). Without this, Save leaves the next
// question scrolled down, hiding its number and the new-category banner.
function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Every screen that needs a session goes through here, so a stale link or the
// phone's back button lands on a usable screen instead of a blank page.
// `live` screens can change scores, so an ended session shows its results.
function WithSession({ live = false, children }) {
  const session = getActiveSession();
  if (!session) return <Navigate to="/" replace />;
  if (live && session.status !== 'active') return <Navigate to="/leaderboard-final" replace />;
  return children;
}

// A running session must never be replaced by going back into setup.
function CreateGuard() {
  return isReturningEditor() ? <Navigate to="/home" replace /> : <SessionCreate />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Entry />} />
        <Route path="/create" element={<CreateGuard />} />
        <Route path="/join" element={<Join />} />
        <Route path="/watch/:code" element={<Watch />} />
        <Route path="/watch/:code/display" element={<Watch display />} />
        <Route path="/home" element={<WithSession live><Home /></WithSession>} />
        <Route path="/manage-teams" element={<WithSession live><ManageTeams /></WithSession>} />
        <Route path="/display" element={<DisplayMode />} />
        <Route path="/score/:questionId" element={<WithSession live><LiveScoring /></WithSession>} />
        <Route path="/deduct" element={<WithSession live><Deduction /></WithSession>} />
        <Route path="/leaderboard" element={<WithSession><Leaderboard /></WithSession>} />
        <Route path="/audit" element={<WithSession><AuditTrail /></WithSession>} />
        <Route path="/leaderboard-final" element={<WithSession><FinalResults /></WithSession>} />
        <Route path="/past-sessions" element={<PastSessions />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
