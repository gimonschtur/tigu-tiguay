import { getLeaderboard } from '../lib/repository';

// FR-M38/FR-M42/UX-M25: the large-screen scoreboard, shared by this device's
// own display and by displays on other devices.
export default function DisplayBoard({ session, view, notice }) {
  const teams = getLeaderboard(session);

  // Many teams: two columns of smaller rows, so all fit on one projector screen.
  const many = teams.length > 5;

  const groups = view === 'round'
    ? session.rounds.map((r) => ({ id: r.id, label: r.name }))
    : view === 'category'
      ? session.rounds.flatMap((r) => r.categories.map((c) => ({ id: c.id, label: `${r.name} \u00b7 ${c.name}`, roundId: r.id })))
      : null;

  return (
    <div className="min-h-screen bg-dark text-cream flex flex-col p-6 lg:p-8">
      <h1 className="font-display text-4xl text-center mb-2">Tigu-Tiguay</h1>
      <p className="text-center text-sm font-semibold tracking-wide text-highlight mb-6">
        {view === 'game' ? 'LEADERBOARD \u00b7 WHOLE GAME' : view === 'round' ? 'LEADERBOARD \u00b7 PER ROUND' : 'LEADERBOARD \u00b7 PER CATEGORY'}
      </p>

      {notice && <p className="text-center text-sm text-cream/80 -mt-4 mb-4">{notice}</p>}

      {view === 'game' && (
        <div
          className={many ? 'grid gap-3 max-w-6xl mx-auto w-full my-auto lg:grid-flow-col lg:grid-cols-2 lg:[grid-template-rows:var(--rows)]' : 'flex-1 flex flex-col gap-4 max-w-3xl mx-auto w-full justify-center'}
          style={many ? { '--rows': `repeat(${Math.ceil(teams.length / 2)}, auto)` } : undefined}
        >
          {teams.map((t) => (
            <div
              key={t.id}
              className={`flex items-center justify-between gap-4 rounded-2xl ${many ? 'px-6 py-3' : 'px-5 py-5 lg:px-8 lg:py-6'} ${t.leading ? 'bg-highlight text-dark' : 'bg-white/10'}`}
            >
              <span className={`${many ? 'text-2xl' : 'text-2xl lg:text-3xl'} font-semibold min-w-0 break-words`}>{t.rank}. {t.name}</span>
              <span className={`${many ? 'text-3xl' : 'text-5xl'} font-extrabold`}>{t.total}</span>
            </div>
          ))}
        </div>
      )}

      {groups && (
        <div className="flex-1 flex flex-col gap-8 max-w-3xl mx-auto w-full overflow-y-auto">
          {groups.map((g) => {
            const groupTeams = getLeaderboard(session, view === 'round' ? { roundId: g.id } : { categoryId: g.id });
            return (
              <div key={g.id} className="flex flex-col gap-3">
                <p className="text-xl font-semibold tracking-wide text-highlight">{g.label}</p>
                {groupTeams.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between rounded-xl px-6 py-4 ${t.leading ? 'bg-highlight text-dark' : 'bg-white/10'}`}
                  >
                    <span className="text-xl font-semibold min-w-0 break-words">{t.rank}. {t.name}</span>
                    <span className="text-4xl font-extrabold">{t.total}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
