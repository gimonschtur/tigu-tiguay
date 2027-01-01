// Calls to the free-tier cloud database (FR-M23). The URL and the publishable
// key are public by design: the database only exposes two functions, and
// writing needs the scorekeeper phone's own secret token.
const env = import.meta.env || {};
const URL_ = env.VITE_CLOUD_URL || 'https://vvcwmetcuyfucmpeoobu.supabase.co';
const KEY = env.VITE_CLOUD_KEY || 'sb_publishable_Ot2xB2exGimi1LSplH-LgA_pDI3diAR';
const TIMEOUT_MS = 10000;

async function call(name, args) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: abort.signal,
    });
    if (!res.ok) throw new Error(`Cloud error ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function pushSession(session, token) {
  // The editor token stays on the scorekeeper's phone.
  const { editorDeviceToken: _private, ...data } = session;
  return call('push_session', { p_code: session.joinCode, p_token: token, p_revision: session.revision, p_data: data });
}

export function fetchSession(code, knownRevision = null) {
  return call('fetch_session', { p_code: code, p_known_revision: knownRevision });
}
