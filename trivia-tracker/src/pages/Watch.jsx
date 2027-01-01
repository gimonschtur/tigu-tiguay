import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useViewedSession } from '../lib/viewer';
import LeaderboardView from '../components/LeaderboardView';
import DisplayBoard from '../components/DisplayBoard';

// FR-M19/FR-M39: another device's session, read-only. It has no scoring
// controls, and the database refuses writes without the scorekeeper's token.
export default function Watch({ display = false }) {
  const navigate = useNavigate();
  const code = (useParams().code || '').toUpperCase();
  const [searchParams] = useSearchParams();
  const { session, state } = useViewedSession(code);

  if (!session) {
    const message = {
      not_found: `No session has the code ${code}. Check it with the scorekeeper.`,
      offline: 'No internet. Trying again…',
    }[state] || 'Loading scores…';
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center ${display ? 'bg-dark text-cream' : 'bg-cream text-dark'}`}>
        <p className="text-lg">{message}</p>
        <button onClick={() => navigate('/join')} className="text-sm font-semibold underline">Back</button>
      </div>
    );
  }

  const ended = session.status === 'ended';
  const offline = state === 'offline';

  if (display) {
    return (
      <DisplayBoard
        session={session}
        view={searchParams.get('view') || 'game'}
        notice={ended ? 'Final results' : offline ? 'Reconnecting… showing the last scores received' : null}
      />
    );
  }

  return (
    <div className="min-h-screen bg-cream text-dark flex flex-col">
      <div className="bg-header text-cream px-4 py-3.5 flex items-center justify-between">
        <button onClick={() => navigate('/')} className="text-sm font-semibold text-cream">Leave</button>
        <span className="text-xs font-semibold text-cream">Leaderboard · {code}</span>
      </div>
      <p role="status" className={`text-xs font-semibold text-center pt-3 ${offline && !ended ? 'text-alert-ink' : 'text-muted'}`}>
        {ended ? 'Final results' : offline ? 'No internet. Showing the last scores received.' : 'Live · view only'}
      </p>
      <LeaderboardView session={session} onDisplay={(view) => navigate(`/watch/${code}/display?view=${view}`)} />
    </div>
  );
}
