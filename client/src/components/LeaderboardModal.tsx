import React, { useState } from 'react';
import { Trophy, X, Crown } from 'lucide-react';
import { LeaderboardEntry, Player } from '../types';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionPlayers?: Player[];
  allTimeEntries: LeaderboardEntry[];
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
  sessionPlayers,
  allTimeEntries,
}) => {
  const [tab, setTab] = useState<'session' | 'alltime'>(sessionPlayers ? 'session' : 'alltime');

  if (!isOpen) return null;

  const sortedSession = [...(sessionPlayers ?? [])].sort((a, b) => b.sessionScore - a.sessionScore);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-semibold text-white">Party Cup & Leaderboard</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sessionPlayers && (
          <div className="grid grid-cols-2 gap-2 p-3 bg-slate-950/60 border-b border-slate-800">
            <button
              type="button"
              onClick={() => setTab('session')}
              className={`py-1.5 text-xs font-medium rounded-lg transition cursor-pointer ${
                tab === 'session' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tonight's Session
            </button>
            <button
              type="button"
              onClick={() => setTab('alltime')}
              className={`py-1.5 text-xs font-medium rounded-lg transition cursor-pointer ${
                tab === 'alltime' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All-Time Legends
            </button>
          </div>
        )}

        <div className="p-4 max-h-96 overflow-y-auto space-y-2">
          {tab === 'session' && sessionPlayers ? (
            sortedSession.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-500 w-5">#{idx + 1}</span>
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: p.avatarColor }}
                  />
                  <span className="text-sm font-medium text-white flex items-center gap-1.5">
                    {p.name}
                    {idx === 0 && p.sessionScore > 0 && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-sky-400">{p.sessionScore} pts</div>
                  <div className="text-[11px] text-slate-500">{p.wins} wins</div>
                </div>
              </div>
            ))
          ) : allTimeEntries.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              No completed games recorded yet. Play a round to claim #1!
            </p>
          ) : (
            allTimeEntries.map((e, idx) => (
              <div
                key={e.name}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-500 w-5">#{idx + 1}</span>
                  <div>
                    <div className="text-sm font-medium text-white flex items-center gap-1.5">
                      {e.name}
                      {idx === 0 && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      🎨 {e.sketchWins} · 🕵️ {e.imposterWins} · 🃏 {e.unoWins} · {e.gamesPlayed} games
                    </div>
                  </div>
                </div>
                <div className="text-sm font-semibold text-amber-400">{e.totalScore} pts</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
