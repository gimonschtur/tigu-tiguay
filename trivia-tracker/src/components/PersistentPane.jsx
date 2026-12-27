import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Compass, Minus, ListChecks } from 'lucide-react';
import NavigateSheet from './NavigateSheet';

export default function PersistentPane({ session, teams, currentQuestionId }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [navigateOpen, setNavigateOpen] = useState(false);
  // Displayed in the order given (team-number order, matching every other
  // screen) — never resorted by score here, unlike the leaderboard itself.
  // Every team on the top score is highlighted; nobody is while all are at 0.
  const top = Math.max(0, ...teams.map((t) => t.total));

  const tabs = [
    { key: 'home', label: 'Home', icon: Home, path: '/home' },
    { key: 'navigate', label: 'Navigate', icon: Compass, action: () => setNavigateOpen(true) },
    { key: 'deduct', label: 'Deduct', icon: Minus, path: '/deduct' },
    { key: 'audit', label: 'Audit', icon: ListChecks, path: '/audit' },
  ];

  return (
    <>
      <div className="bg-header sticky bottom-0">
        <div className="flex gap-1.5 px-2.5 pt-2.5 pb-2 overflow-x-auto">
          {teams.map((t) => (
            <div key={t.id} className={`flex-1 min-w-[74px] rounded-lg px-2 py-1.5 ${top > 0 && t.total === top ? 'bg-highlight text-dark' : 'bg-white/10 text-cream'}`}>
              <p className="text-[10px] font-medium truncate">{t.name}</p>
              <p className="text-sm font-semibold leading-tight">{t.total}</p>
            </div>
          ))}
        </div>
        <div className="flex border-t border-white/15">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.path && location.pathname === tab.path;
            return (
              <button
                key={tab.key}
                onClick={() => (tab.action ? tab.action() : navigate(tab.path))}
                className={`flex-1 py-3 flex flex-col items-center gap-1 text-xs font-medium ${active ? 'text-cream bg-white/15 font-bold' : 'text-cream'}`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {navigateOpen && (
        <NavigateSheet session={session} currentQuestionId={currentQuestionId} onClose={() => setNavigateOpen(false)} />
      )}
    </>
  );
}
