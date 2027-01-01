import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveSession } from '../lib/repository';
import { fetchSession } from '../lib/cloud';

// UX-M26: choose Viewer or Display before joining, determining which layout
// the connecting device gets (FR-M39). This device's own session opens from
// local storage, so it works offline; any other code is looked up in the
// cloud (FR-M19, FR-M23).
export default function Join() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [mode, setMode] = useState('viewer');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleJoin(e) {
    e.preventDefault();
    if (getActiveSession()?.joinCode === code) {
      navigate(mode === 'display' ? '/display' : '/leaderboard');
      return;
    }
    if (code.length < 6) {
      setError('Enter all six characters of the code.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await fetchSession(code);
      if (result.status === 'ok') {
        navigate(mode === 'display' ? `/watch/${code}/display` : `/watch/${code}`);
        return;
      }
      setError('No session has that code. Check it with the scorekeeper.');
    } catch {
      setError('Can’t connect. Check your internet and try again.');
    }
    setBusy(false);
  }

  return (
    <div className="min-h-screen bg-cream text-dark flex flex-col">
      <div className="bg-header text-cream px-4 py-3.5 flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-sm font-semibold">Back</button>
        <span className="flex-1 text-center font-display text-lg">Join a session</span>
        <span className="w-10" />
      </div>

      <form onSubmit={handleJoin} className="flex-1 p-6 flex flex-col gap-6 max-w-sm mx-auto w-full">
        <p className="text-sm text-muted leading-relaxed">
          Enter the code shown on the scorekeeper’s home screen.
        </p>

        <div className="flex flex-col gap-2.5">
          <p className="text-xs font-semibold tracking-wide text-muted">JOIN AS</p>
          <div className="flex gap-1.5 bg-card border border-dark/10 rounded-xl p-1">
            {[['viewer', 'Viewer'], ['display', 'Display']].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold ${mode === key ? 'bg-dark text-cream' : 'text-muted'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">
            {mode === 'viewer'
              ? 'A normal read-only view of scores and the leaderboard.'
              : 'A large, passive display for a projector or shared screen — no touch controls.'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="text-xs font-semibold tracking-wide text-muted">SESSION CODE</p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ABC123"
            maxLength={6}
            aria-label="Session code"
            autoComplete="off"
            className="bg-card border border-dark/25 rounded-xl px-4 py-4 text-center text-2xl font-extrabold tracking-widest"
          />
        </div>

        {error && <p role="alert" className="text-sm font-semibold text-alert-ink">{error}</p>}

        <button type="submit" disabled={busy} className="bg-primary text-cream font-semibold py-3.5 rounded-xl disabled:opacity-60">
          {busy ? 'Joining…' : 'Join'}
        </button>
      </form>
    </div>
  );
}
