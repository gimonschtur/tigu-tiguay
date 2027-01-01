// Uploads the scorekeeper's session in the background (FR-M23, NFR-S02).
//
// Each upload carries the whole session, so only the newest one matters: after
// a lost connection, one upload catches the cloud up. An ended session stays
// on the list until it is uploaded, even after the scorekeeper taps Done.
import { useSyncExternalStore } from 'react';
import { getActiveSession, getPastSessions, isReturningEditor, onSessionSaved, replaceJoinCode } from './repository.js';
import { pushSession } from './cloud.js';

const UPLOADS_KEY = 'trivia_cloud_uploads'; // [{ sessionId, token, syncedRevision }]
const RETRY_MS = 5000;

let status = 'pending';
const listeners = new Set();
function setStatus(next) {
  if (next === status) return;
  status = next;
  listeners.forEach((fn) => fn());
}

function loadUploads() {
  try {
    return JSON.parse(localStorage.getItem(UPLOADS_KEY)) || [];
  } catch {
    return [];
  }
}

function updateUploads(change) {
  const next = change(loadUploads());
  localStorage.setItem(UPLOADS_KEY, JSON.stringify(next));
}

function makeToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
}

function findSession(id) {
  const active = getActiveSession();
  return active?.id === id ? active : getPastSessions().find((s) => s.id === id);
}

// Starts tracking the active session, including one begun on an older version.
function trackActive() {
  const active = getActiveSession();
  if (!active || !isReturningEditor()) return;
  if (loadUploads().some((u) => u.sessionId === active.id)) return;
  updateUploads((list) => [...list, { sessionId: active.id, token: makeToken(), syncedRevision: -1 }]);
}

async function uploadOne({ sessionId, token, syncedRevision }) {
  const session = findSession(sessionId);
  if (!session) {
    updateUploads((list) => list.filter((u) => u.sessionId !== sessionId));
    return 'synced';
  }
  const revision = session.revision || 0;
  if (syncedRevision < revision) {
    const result = await pushSession({ ...session, revision }, token);
    if (result.status === 'code_taken' && syncedRevision < 0 && replaceJoinCode(sessionId)) return 'again';
    if (result.status !== 'ok') return 'blocked';
    updateUploads((list) => list.map((u) => (u.sessionId === sessionId ? { ...u, syncedRevision: revision } : u)));
  }
  const latest = findSession(sessionId);
  if (latest && (latest.revision || 0) > revision) return 'again'; // saved during the upload
  if (session.status === 'ended') updateUploads((list) => list.filter((u) => u.sessionId !== sessionId));
  return 'synced';
}

// One upload at a time; a second caller shares the run already under way.
let running = null;
export function flush() {
  running ??= (async () => {
    await null; // without this, a run with nothing to do ends before `running` is set
    try {
      trackActive();
      for (const { sessionId } of loadUploads()) {
        let result = 'again';
        while (result === 'again') {
          const upload = loadUploads().find((u) => u.sessionId === sessionId);
          if (!upload) { result = 'synced'; break; }
          result = await uploadOne(upload);
        }
        if (getActiveSession()?.id === sessionId) setStatus(result);
      }
    } catch {
      setStatus('pending'); // offline or server trouble: the timer tries again
    } finally {
      running = null;
    }
  })();
  return running;
}

export function hasPendingUpload() {
  const active = getActiveSession();
  return loadUploads().some((u) => u.syncedRevision < (findSession(u.sessionId)?.revision || 0))
    || !!(active && isReturningEditor() && !loadUploads().some((u) => u.sessionId === active.id));
}

export function startSync() {
  onSessionSaved(() => { setStatus('pending'); flush(); });
  window.addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
  setInterval(() => { if (hasPendingUpload()) flush(); }, RETRY_MS);
  flush();
}

export function useSyncStatus() {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => status);
}
