import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { getActiveSession, renameTeam, addTeam } from '../lib/repository';
import TopBar from '../components/TopBar';

export default function ManageTeams() {
  const navigate = useNavigate();
  const session = getActiveSession();
  const [names, setNames] = useState(() => Object.fromEntries(session.teams.map((t) => [t.id, t.name])));

  const [added, setAdded] = useState([]);

  function handleSave() {
    session.teams.forEach((t) => {
      const newName = (names[t.id] || '').trim();
      if (newName && newName !== t.name) renameTeam(t.id, newName);
    });
    added.forEach((name) => addTeam(name));
    navigate('/home');
  }

  return (
    <div className="min-h-screen bg-cream text-dark flex flex-col">
      <TopBar label="Manage teams" />

      <div className="flex-1 p-4 flex flex-col gap-2.5 max-w-sm mx-auto w-full">
        <p className="text-xs text-muted mb-1">Rename a team or add a late one. A new team starts at 0. Nothing changes until you save.</p>
        {session.teams.map((t) => (
          <input
            key={t.id}
            value={names[t.id]}
            onChange={(e) => setNames({ ...names, [t.id]: e.target.value })}
            className="border border-dark/25 rounded-lg px-3 py-2.5 bg-card"
          />
        ))}
        {added.map((name, i) => (
          <input
            key={i}
            value={name}
            placeholder="New team name"
            aria-label="New team name"
            onChange={(e) => setAdded(added.map((n, j) => (j === i ? e.target.value : n)))}
            className="border border-primary rounded-lg px-3 py-2.5 bg-card"
          />
        ))}
        <button onClick={() => setAdded([...added, ''])} className="self-start flex items-center gap-1 text-primary-ink text-sm font-semibold py-2">
          <Plus size={16} /> Add team
        </button>
      </div>

      <div className="p-4">
        <button onClick={handleSave} className="w-full bg-primary text-cream font-semibold py-3.5 rounded-xl">
          Save changes
        </button>
      </div>
    </div>
  );
}
