import React, { useState } from 'react';
import { Zap, Users, ArrowRight, Trophy, Check } from 'lucide-react';
import { GRASSP_CHARACTERS } from '../characters';
import { GrasshopperLogo } from './GrasshopperLogo';

interface HomeScreenProps {
  initialName: string;
  initialCharacterId: string;
  initialCode: string;
  connected: boolean;
  error: string | null;
  onCreateRoom: (name: string, characterId: string) => void;
  onJoinRoom: (name: string, code: string, characterId: string) => void;
  onOpenLeaderboard: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  initialName,
  initialCharacterId,
  initialCode,
  connected,
  error,
  onCreateRoom,
  onJoinRoom,
  onOpenLeaderboard,
}) => {
  const [characterId, setCharacterId] = useState(initialCharacterId || 'gungun');
  const [name, setName] = useState(initialName || 'GunGun');
  const [code, setCode] = useState(initialCode);
  const [mode, setMode] = useState<'join' | 'create'>(initialCode ? 'join' : 'create');

  const handleSelectCharacter = (charId: string, charName: string) => {
    setCharacterId(charId);
    const isPresetOrEmpty =
      !name.trim() || GRASSP_CHARACTERS.some((c) => c.name.toLowerCase() === name.trim().toLowerCase());
    if (isPresetOrEmpty) {
      setName(charName);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (mode === 'create') {
      onCreateRoom(name.trim(), characterId);
    } else if (code.trim()) {
      onJoinRoom(name.trim(), code.trim().toUpperCase(), characterId);
    }
  };

  return (
    <div className="min-h-full playground-bg flex flex-col items-center justify-center px-4 py-6">
      <div className="w-full max-w-lg space-y-5">
        {/* Hero Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-[#39FF14]/30 text-xs font-medium text-slate-300">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-[#39FF14] shadow-[0_0_8px_#39FF14]' : 'bg-amber-400 animate-pulse'}`} />
            {connected ? 'Playground Online' : 'Waking up server...'}
            <span className="text-slate-600">|</span>
            <span className="font-mono tracking-widest text-[#39FF14] font-semibold">GRASSP</span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <GrasshopperLogo className="w-11 h-11 drop-shadow-[0_0_12px_rgba(57,255,20,0.45)]" />
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Grasshopper&apos;s <span className="text-[#39FF14]">Playground</span>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Equip a GRASSP character &amp; jump into Sketch, Imposter, or UNO.
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-[#39FF14]/30 transition rounded-2xl p-5 neon-card space-y-5">
          {/* 6 Equipable GRASSP Characters */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Equip Character
              </span>
              <span className="text-[11px] text-[#39FF14]/80 font-mono">6 Squad Slots</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {GRASSP_CHARACTERS.map((char) => {
                const selected = characterId === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => handleSelectCharacter(char.id, char.name)}
                    className={`relative flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-xl border transition cursor-pointer ${
                      selected
                        ? 'bg-slate-950 border-[#39FF14] shadow-[0_0_14px_-4px_rgba(57,255,20,0.6)] scale-[1.03]'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#39FF14] text-slate-950 flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border"
                      style={{
                        backgroundColor: `${char.color}20`,
                        borderColor: `${char.color}80`,
                        color: char.color,
                      }}
                    >
                      {char.emoji}
                    </span>
                    <span className="text-[11px] font-semibold text-white truncate max-w-full">
                      {char.name}
                    </span>
                    <span className="text-[9px] text-slate-400 leading-none">{char.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Create / Join Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800/80">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer ${
                mode === 'create'
                  ? 'bg-slate-800 text-[#39FF14] shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Room
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer ${
                mode === 'join'
                  ? 'bg-slate-800 text-[#39FF14] shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Join with Code
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Player Name <span className="text-slate-500">(editable for guests too)</span>
              </label>
              <input
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-[#39FF14] transition text-sm"
                required
              />
            </div>

            {mode === 'join' && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Room Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. K7M9P"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-[#39FF14] transition text-sm tracking-widest font-mono uppercase"
                  required
                />
              </div>
            )}

            {error && (
              <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!connected || !name.trim() || (mode === 'join' && !code.trim())}
              className="w-full py-2.5 px-4 rounded-xl bg-[#39FF14] hover:bg-[#52ff33] disabled:opacity-40 disabled:pointer-events-none text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition neon-btn cursor-pointer"
            >
              {mode === 'create' ? (
                <>
                  <Zap className="w-4 h-4 fill-slate-950" />
                  Launch Private Playground
                </>
              ) : (
                <>
                  <Users className="w-4 h-4" />
                  Enter Playground
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="w-full py-2.5 px-4 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-[#39FF14]/40 text-slate-300 text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Trophy className="w-3.5 h-3.5 text-[#39FF14]" />
          GRASSP All-Time Leaderboard
        </button>

        <p className="text-center text-[11px] text-slate-500">
          Built by{' '}
          <a
            href="https://sudeep-portfolio-delta.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-[#39FF14] underline underline-offset-2 transition"
          >
            Sudeep Bhandari
          </a>
        </p>
      </div>
    </div>
  );
};
