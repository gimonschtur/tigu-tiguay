// Tests for background upload (src/lib/cloudSync.js), run with Node against a
// mocked localStorage and a fake cloud that follows the same rules as the
// database functions in supabase/migrations.

const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = v; },
  removeItem: (k) => { delete store[k]; },
};

const cloud = new Map();
let online = true;
let uploads = 0;
let duringUpload = null;
global.fetch = async (url, { body }) => {
  if (!online) throw new TypeError('Failed to fetch');
  const a = JSON.parse(body);
  const reply = (r) => ({ ok: true, json: async () => r });
  const row = cloud.get(a.p_code);
  if (url.endsWith('fetch_session')) return reply(row ? { status: 'ok', ...row } : { status: 'not_found' });
  uploads++;
  if (row && row.token !== a.p_token) return reply({ status: 'code_taken' });
  if (!row || a.p_revision > row.revision) cloud.set(a.p_code, { token: a.p_token, revision: a.p_revision, data: a.p_data });
  const hook = duringUpload; duringUpload = null; hook?.();
  return reply({ status: 'ok' });
};

const repo = await import('../src/lib/repository.js');
const sync = await import('../src/lib/cloudSync.js');

let pass = 0, fail = 0;
function assert(desc, cond) {
  if (cond) { pass++; console.log(`  PASS  ${desc}`); }
  else { fail++; console.log(`  FAIL  ${desc}`); }
}
function fresh() {
  Object.keys(store).forEach((k) => delete store[k]);
  cloud.clear(); online = true; uploads = 0;
  return repo.createSession({
    rounds: [{ id: 'r1', name: 'Round 1', categories: [{ id: 'c1', name: 'Cat A', questions: [{ id: 'AA01', status: 'unanswered' }, { id: 'AA02', status: 'unanswered' }] }] }],
    teams: [{ id: 't1', name: 'Team A' }, { id: 't2', name: 'Team B' }],
  });
}
const cloudTotal = (code, team) => repo.getTeamTotal(cloud.get(code).data, team);

console.log('\n1. Upload \u2014 FR-M23');
{
  const s = fresh();
  await sync.flush();
  assert('a new session reaches the cloud', cloud.has(s.joinCode));
  assert('the editor token is never uploaded', !('editorDeviceToken' in cloud.get(s.joinCode).data));
  repo.saveQuestionScores('AA01', 'r1', 'c1', { t1: 2 });
  await sync.flush();
  assert('a saved score reaches the cloud', cloudTotal(s.joinCode, 't1') === 2);
  const before = uploads;
  await sync.flush();
  assert('nothing is uploaded when nothing changed', uploads === before && !sync.hasPendingUpload());
}

console.log('\n2. Lost connection \u2014 NFR-S02');
{
  const s = fresh();
  await sync.flush();
  online = false;
  repo.saveQuestionScores('AA01', 'r1', 'c1', { t1: 2 });
  await sync.flush();
  repo.saveQuestionScores('AA02', 'r1', 'c1', { t1: 3, t2: 1 });
  await sync.flush();
  assert('scores stay on the phone while offline', repo.getTeamTotal(repo.getActiveSession(), 't1') === 5);
  assert('the phone knows an upload is waiting', sync.hasPendingUpload());
  online = true; uploads = 0;
  await sync.flush();
  assert('one upload catches up', uploads === 1 && cloudTotal(s.joinCode, 't1') === 5 && cloudTotal(s.joinCode, 't2') === 1);
}

console.log('\n3. A score saved during an upload is not missed');
{
  const s = fresh();
  duringUpload = () => repo.saveQuestionScores('AA01', 'r1', 'c1', { t2: 4 });
  await sync.flush();
  assert('the later score is uploaded too', cloudTotal(s.joinCode, 't2') === 4 && !sync.hasPendingUpload());
}

console.log('\n4. Session ended offline and closed');
{
  const s = fresh();
  await sync.flush();
  online = false;
  repo.applyDeduction('t1', 1);
  repo.saveQuestionScores('AA01', 'r1', 'c1', { t1: 7 });
  repo.endSession(); repo.clearActiveSession();
  await sync.flush();
  online = true;
  await sync.flush();
  assert('the final result still reaches the cloud', cloud.get(s.joinCode).data.status === 'ended' && cloudTotal(s.joinCode, 't1') === 7);
  assert('nothing is left waiting', !sync.hasPendingUpload());
}

console.log('\n5. Join code already in use');
{
  const s = fresh();
  cloud.set(s.joinCode, { token: 'someone else', revision: 99, data: { teams: [] } });
  await sync.flush();
  const now = repo.getActiveSession();
  assert('the session gets a new code', now.joinCode !== s.joinCode && cloud.has(now.joinCode));
  assert('the other session is untouched', cloud.get(s.joinCode).token === 'someone else');
}

console.log('\n6. Session begun on an older app version');
{
  const s = fresh();
  const old = repo.getActiveSession(); delete old.revision;
  store.trivia_active_session = JSON.stringify(old);
  await sync.flush();
  repo.saveQuestionScores('AA01', 'r1', 'c1', { t1: 2 });
  await sync.flush();
  assert('it starts syncing after the update', cloudTotal(s.joinCode, 't1') === 2);
}

console.log('\n7. App opened with no session, then one is started');
{
  Object.keys(store).forEach((k) => delete store[k]);
  await sync.flush();
  const s = fresh();
  await sync.flush();
  assert('the new session still uploads', cloud.has(s.joinCode));
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail > 0 ? 1 : 0);
