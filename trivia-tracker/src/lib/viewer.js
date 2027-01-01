// A read-only copy of someone else's session (FR-M10, FR-M19). Viewers poll
// the cloud (design option C) and keep the last scores they saw, so a refresh
// or a weak connection still shows something.
import { useEffect, useState } from 'react';
import { fetchSession } from './cloud.js';

const VIEW_KEY = 'trivia_viewed_session'; // separate from the scorekeeper's own keys
const POLL_MS = 2500;

function loadViewed(code) {
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY));
    return saved?.code === code ? saved : null;
  } catch {
    return null;
  }
}

// Returns { session, state }; state is loading, live, offline, or not_found.
export function useViewedSession(code) {
  const [view, setView] = useState(() => ({ session: loadViewed(code)?.session || null, state: 'loading' }));

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let timer = null;
    let { session = null, revision = null } = loadViewed(code) || {};

    async function poll() {
      if (stopped || busy || document.hidden) return;
      busy = true;
      try {
        const result = await fetchSession(code, revision);
        if (stopped) return;
        if (result.status === 'ok') {
          session = result.data;
          revision = result.revision;
          try {
            localStorage.setItem(VIEW_KEY, JSON.stringify({ code, session, revision }));
          } catch { /* storage full or blocked: the screen still updates */ }
        }
        setView({ session, state: result.status === 'not_found' ? 'not_found' : 'live' });
        if (session?.status === 'ended') clearInterval(timer);
      } catch {
        if (!stopped) setView({ session, state: 'offline' });
      } finally {
        busy = false;
      }
    }

    timer = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', poll);
    window.addEventListener('online', poll);
    poll();
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', poll);
      window.removeEventListener('online', poll);
    };
  }, [code]);

  return view;
}
