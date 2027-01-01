import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveSession, getTeamsInOrder } from '../lib/repository';
import LeaderboardView from '../components/LeaderboardView';
import PersistentPane from '../components/PersistentPane';
import TopBar from '../components/TopBar';

export default function Leaderboard() {
  const navigate = useNavigate();
  const [session] = useState(getActiveSession());

  return (
    <div className="min-h-screen bg-cream text-dark flex flex-col">
      <TopBar label="Leaderboard" />
      <LeaderboardView session={session} onDisplay={(view) => navigate(`/display?view=${view}`)} />
      <PersistentPane session={session} teams={getTeamsInOrder(session)} />
    </div>
  );
}
