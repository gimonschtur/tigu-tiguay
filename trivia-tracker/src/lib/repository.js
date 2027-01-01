// SessionRepository: the scorekeeper phone's copy of the session.
//
// Every change is written to localStorage first, so scoring never waits for
// the internet. cloudSync.js then uploads the saved session in the background
// (FR-M23). Viewers on other devices read the cloud copy through viewer.js
// and never touch the keys below.

const SESSION_KEY = 'trivia_active_session';
const PAST_SESSIONS_KEY = 'trivia_past_sessions';
const EDITOR_TOKEN_KEY = 'trivia_editor_token';

import { makeId, makeJoinCode } from './id.js';

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Each save raises the revision, so the cloud can tell newer from older.
const saveListeners = new Set();
export function onSessionSaved(fn) {
  saveListeners.add(fn);
  return () => saveListeners.delete(fn);
}

function saveSession(session) {
  session.revision = (session.revision || 0) + 1;
  save(SESSION_KEY, session);
  saveListeners.forEach((fn) => fn());
}

export function createSession({ rounds, teams }) {
  const joinCode = makeJoinCode();
  const session = {
    id: makeId('session'),
    joinCode,
    status: 'active',
    createdAt: Date.now(),
    endedAt: null,
    editorDeviceToken: makeId('editor'),
    rounds,
    teams,
    auditEntries: [],
  };
  save(EDITOR_TOKEN_KEY, session.editorDeviceToken);
  saveSession(session);
  return session;
}

export function getActiveSession() {
  return load(SESSION_KEY, null);
}

export function isReturningEditor() {
  const session = getActiveSession();
  const token = load(EDITOR_TOKEN_KEY, null);
  return !!(session && session.status === 'active' && token && session.editorDeviceToken === token);
}

// Generic single-entry append — used for deductions, which commit
// immediately (there is no staging step for a deduction). Question scoring
// no longer goes through this function; see saveQuestionScores below.
export function appendAuditEntry(entry) {
  const session = getActiveSession();
  if (!session || session.status !== 'active') return null;
  const fullEntry = {
    id: makeId('audit'),
    timestamp: Date.now(),
    ...entry,
  };
  session.auditEntries.push(fullEntry);
  saveSession(session);
  return fullEntry;
}

// FR-M22/FR-M54: a deduction never takes more than the team has. The amount
// is capped when it is recorded, so points earned later count in full instead
// of paying off a hidden negative balance. Returns null if there is nothing
// to deduct.
export function applyDeduction(teamId, amount, reason) {
  const session = getActiveSession();
  if (!session || session.status !== 'active') return null;
  const capped = Math.min(amount, getTeamTotal(session, teamId));
  if (!(capped > 0)) return null;
  return appendAuditEntry({
    teamId, questionId: null, roundId: null, categoryId: null, pointValue: -capped, type: 'deduction', reason: reason || null,
  });
}

// FR-M55: reverses a mistaken deduction. The original stays in the audit
// trail; a matching entry gives the points back. Works once per deduction.
export function undoDeduction(entryId) {
  const session = getActiveSession();
  const entry = session?.auditEntries.find((e) => e.id === entryId);
  if (!entry || entry.type !== 'deduction' || isDeductionUndone(session, entryId)) return null;
  return appendAuditEntry({
    teamId: entry.teamId, questionId: null, roundId: null, categoryId: null, pointValue: -entry.pointValue, type: 'deduction-undo', undoes: entryId,
  });
}

export function isDeductionUndone(session, entryId) {
  return session.auditEntries.some((e) => e.undoes === entryId);
}

export function hasDeduction(session, teamId) {
  return session.auditEntries.some((e) => e.type === 'deduction' && e.teamId === teamId && !isDeductionUndone(session, e.id));
}

// FR-M56: add a late team during an active session. It starts at zero.
export function addTeam(name) {
  const session = getActiveSession();
  const trimmed = (name || '').trim();
  if (!session || session.status !== 'active' || !trimmed) return null;
  const team = { id: makeId('team'), name: trimmed };
  session.teams.push(team);
  saveSession(session);
  return team;
}

// FR-M28: rename a team at any point during an active session, not just
// during session creation.
export function renameTeam(teamId, name) {
  const session = getActiveSession();
  if (!session || session.status !== 'active') return null;
  const team = session.teams.find((t) => t.id === teamId);
  if (!team) return null;
  team.name = name;
  saveSession(session);
  return session;
}

// FR-M29/FR-M32/FR-M33: commits every team's staged value for a question in
// a single batch, only when the score tracker presses Save — nothing is
// written to the audit trail, and the question's status does not change,
// from staging a button/input value alone.
//
// stagedByTeam: { [teamId]: number | string }. A staged value of 0 is
// treated as "nothing to save" for that team (FR-M32) — any existing
// recorded score for them is left untouched, matching FR-M20's 1-100 range
// (0 is never itself a valid recorded score).
export function saveQuestionScores(questionId, roundId, categoryId, stagedByTeam) {
  const session = getActiveSession();
  if (!session || session.status !== 'active') return null;
  const timestamp = Date.now();

  for (const [teamId, rawValue] of Object.entries(stagedByTeam)) {
    const n = Number(rawValue) || 0;
    const existing = getLatestQuestionEntry(session, questionId, teamId);

    if (n === 0) {
      // FR-M32: no prior record and nothing staged — genuinely nothing to save.
      if (!existing) continue;
      // FR-M50: the sole exception — a team who already has a recorded
      // score can be explicitly corrected DOWN to zero. Skip only if
      // they're already at zero (no real change).
      if (existing.pointValue === 0) continue;
      session.auditEntries.push({
        id: makeId('audit'),
        timestamp,
        teamId,
        questionId,
        roundId,
        categoryId,
        pointValue: 0,
        type: 'correction',
      });
      continue;
    }

    if (existing && existing.pointValue === n) continue; // unchanged, skip
    session.auditEntries.push({
      id: makeId('audit'),
      timestamp,
      teamId,
      questionId,
      roundId,
      categoryId,
      pointValue: n,
      type: existing ? 'correction' : 'score',
    });
  }

  for (const round of session.rounds) {
    for (const category of round.categories) {
      const q = category.questions.find((q) => q.id === questionId);
      if (q) q.status = 'scored'; // FR-M33: only here, only on save
    }
  }

  saveSession(session);
  return getActiveSession();
}

// Used only if another event already holds this join code in the cloud.
export function replaceJoinCode(sessionId) {
  const session = getActiveSession();
  if (!session || session.id !== sessionId) return null;
  session.joinCode = makeJoinCode();
  saveSession(session);
  return session.joinCode;
}

export function endSession() {
  const session = getActiveSession();
  if (!session) return null;
  session.status = 'ended';
  session.endedAt = Date.now();
  saveSession(session);
  const past = load(PAST_SESSIONS_KEY, []);
  past.unshift(session);
  save(PAST_SESSIONS_KEY, past);
  localStorage.removeItem(EDITOR_TOKEN_KEY);
  return session;
}

export function clearActiveSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(EDITOR_TOKEN_KEY);
}

export function getPastSessions() {
  return load(PAST_SESSIONS_KEY, []);
}

// --- Derived totals (see design doc §3.1: computed from AuditEntry, not stored) ---

export function getTeamTotal(session, teamId, { roundId, categoryId } = {}) {
  const entries = session.auditEntries.filter((e) => e.teamId === teamId
    && (!roundId || e.roundId === roundId)
    && (!categoryId || e.categoryId === categoryId));

  // Score/correction entries are tied to a question — only the most recent
  // entry per question counts toward the total (a correction supersedes the
  // original, it does not add on top of it). Deductions have no questionId
  // and always count individually/cumulatively.
  const latestByQuestion = new Map();
  let deductionSum = 0;
  for (const e of entries) {
    if (e.questionId) {
      // Entries are only ever appended, so the last one in the array is the
      // newest. Timestamps are not used: the phone's clock can move backwards.
      latestByQuestion.set(e.questionId, e);
    } else {
      deductionSum += e.pointValue;
    }
  }
  const scoreSum = [...latestByQuestion.values()].reduce((sum, e) => sum + e.pointValue, 0);
  return Math.max(0, scoreSum + deductionSum); // FR-M22: floor at zero
}

export function getLeaderboard(session, scope) {
  const teams = session.teams
    .map((team) => ({ ...team, total: getTeamTotal(session, team.id, scope) }))
    .sort((a, b) => b.total - a.total);
  // FR-M53: tied teams share a rank (1, 1, 3). `leading` is true for every
  // team on the top score, and for nobody while all teams are at zero.
  return teams.map((t) => ({
    ...t,
    rank: teams.findIndex((o) => o.total === t.total) + 1,
    leading: t.total > 0 && t.total === teams[0].total,
    tied: teams.filter((o) => o.total === t.total).length > 1,
  }));
}

// Same shape as getLeaderboard, but preserves team-number/creation order —
// used anywhere teams are displayed but not ranked (the persistent pane,
// the live scoring rows), so a team's position never shifts as scores change.
export function getTeamsInOrder(session) {
  return session.teams.map((team) => ({ ...team, total: getTeamTotal(session, team.id) }));
}

export function getAuditEntries(session, filters = {}) {
  return session.auditEntries
    .filter((e) => (!filters.roundId || e.roundId === filters.roundId)
      && (!filters.categoryId || e.categoryId === filters.categoryId)
      && (!filters.questionId || e.questionId === filters.questionId)
      && (!filters.teamId || e.teamId === filters.teamId))
    .reverse(); // newest first — entries are appended in order
}

// Returns the most recent entry for a given team on a given question, or
// undefined if none exists. A plain .find() would return the FIRST match,
// which is wrong once a correction entry exists alongside the original.
export function getLatestQuestionEntry(session, questionId, teamId) {
  // Array order, not timestamps — see getTeamTotal.
  return session.auditEntries.filter((e) => e.questionId === questionId && e.teamId === teamId).at(-1);
}

export function getAllQuestionsFlat(session) {
  const list = [];
  for (const round of session.rounds) {
    for (const category of round.categories) {
      for (const question of category.questions) {
        list.push({ ...question, roundId: round.id, roundName: round.name, categoryId: category.id, categoryName: category.name });
      }
    }
  }
  return list;
}
