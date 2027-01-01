import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getActiveSession } from '../lib/repository';
import DisplayBoard from '../components/DisplayBoard';

// FR-M38/FR-M42/UX-M25: a passive, non-interactive large-screen view, dark
// themed for projector contrast. Supports the same three breakdowns as the
// Leaderboard screen (FR-M42) — which view to show comes from the "view"
// query param, set when launched from Leaderboard (FR-M43/UX-M31) to carry
// over whatever was currently selected there; defaults to "game" when
// opened cold (e.g. from the Join screen's Display option, UX-M26).
// Reads this device's own session every 2s, so it works with no internet.
// Displays on other devices use Watch.jsx.
export default function DisplayMode() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view') || 'game';
  const [session, setSession] = useState(getActiveSession());

  useEffect(() => {
    const id = setInterval(() => setSession(getActiveSession()), 2000);
    return () => clearInterval(id);
  }, []);

  if (!session) {
    return (
      <div className="min-h-screen bg-dark text-cream flex flex-col items-center justify-center gap-4">
        <p className="text-xl">No active session on this device</p>
        <button onClick={() => navigate('/')} className="text-cream/70 text-sm underline">Back</button>
      </div>
    );
  }

  return <DisplayBoard session={session} view={view} />;
}
