import React, { useState } from 'react';
import {
  Brush,
  EyeOff,
  Layers,
  Play,
  Settings2,
  BookOpen,
  Plus,
  Trash2,
  Crown,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { CustomWordPack, GameType, RoomStatePayload } from '../types';
import { GRASSP_CHARACTERS, getCharacterById } from '../characters';
import { saveCharacterId, socket } from '../socket';

interface LobbyProps {
  room: RoomStatePayload;
  myPlayerId: string;
  onStartGame: (game: Exclude<GameType, 'lobby'>) => void;
  onUpdateSettings: (settings: Partial<RoomStatePayload['settings']>) => void;
  onUpdateCustomWords: (pack: CustomWordPack) => void;
}

export const Lobby: React.FC<LobbyProps> = ({
  room,
  myPlayerId,
  onStartGame,
  onUpdateSettings,
  onUpdateCustomWords,
}) => {
  const isHost = room.hostId === myPlayerId;
  const connectedCount = room.players.filter((p) => p.connected).length;
  const me = room.players.find((p) => p.id === myPlayerId);

  const [selectedGame, setSelectedGame] = useState<Exclude<GameType, 'lobby'> | null>(null);
  const [newSketchWord, setNewSketchWord] = useState('');
  const [newImpWord, setNewImpWord] = useState('');
  const [newImpDecoy, setNewImpDecoy] = useState('');
  const [newImpHint, setNewImpHint] = useState('');

  const addSketchWord = () => {
    if (!newSketchWord.trim()) return;
    onUpdateCustomWords({
      ...room.customWords,
      sketchWords: [...room.customWords.sketchWords, newSketchWord.trim()],
    });
    setNewSketchWord('');
  };

  const removeSketchWord = (idx: number) => {
    onUpdateCustomWords({
      ...room.customWords,
      sketchWords: room.customWords.sketchWords.filter((_, i) => i !== idx),
    });
  };

  const addImposterPair = () => {
    if (!newImpWord.trim() || !newImpDecoy.trim() || !newImpHint.trim()) return;
    onUpdateCustomWords({
      ...room.customWords,
      imposterPairs: [
        ...room.customWords.imposterPairs,
        { word: newImpWord.trim(), decoy: newImpDecoy.trim(), hint: newImpHint.trim() },
      ],
    });
    setNewImpWord('');
    setNewImpDecoy('');
    setNewImpHint('');
  };

  const removeImposterPair = (idx: number) => {
    onUpdateCustomWords({
      ...room.customWords,
      imposterPairs: room.customWords.imposterPairs.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-5">
      {/* Players strip */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 neon-card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Squad in Playground ({connectedCount})
          </h2>
          {connectedCount < 2 && (
            <span className="text-xs text-amber-400">Need 2+ players to start</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {room.players.map((p) => {
            const char = getCharacterById(p.characterId);
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium ${
                  p.connected
                    ? 'bg-slate-950/85 border-slate-800 text-slate-100'
                    : 'bg-slate-950/30 border-slate-800/40 text-slate-500'
                }`}
              >
                {char ? (
                  <span className="text-sm leading-none">{char.emoji}</span>
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.connected ? p.avatarColor : '#475569' }}
                  />
                )}
                <span style={{ color: p.connected ? p.avatarColor : undefined }}>{p.name}</span>
                {p.isHost && <Crown className="w-3 h-3 text-amber-400" />}
                {p.sessionScore > 0 && (
                  <span className="text-[11px] text-[#39FF14] font-mono">{p.sessionScore}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Quick Character Switcher */}
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500 mr-1">Equip:</span>
          {GRASSP_CHARACTERS.map((char) => {
            const equipped = me?.characterId === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  saveCharacterId(char.id);
                  socket.emit('room:equip-character', char.id);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                  equipped
                    ? 'bg-slate-950 border-[#39FF14] text-white shadow-[0_0_10px_-3px_rgba(57,255,20,0.6)]'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span>{char.emoji}</span>
                <span>{char.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Game Picker OR Step 2: Selected Game Host Controls */}
      {!selectedGame ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Sketch & Guess */}
          <div className="bg-slate-900/80 border border-slate-800 hover:border-sky-500/40 transition rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <Brush className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-white">Sketch &amp; Guess</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Draw the secret word on touch or mouse while friends race to guess in chat.
              </p>
            </div>
            <button
              type="button"
              disabled={!isHost}
              onClick={() => setSelectedGame('sketch')}
              className="w-full py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              {isHost ? 'Select & Configure' : 'Host Picks'}
            </button>
          </div>

          {/* Guess the Imposter */}
          <div className="bg-slate-900/80 border border-slate-800 hover:border-rose-500/40 transition rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <EyeOff className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-white">Guess the Imposter</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Innocents share a word; the Imposter gets a decoy + hint. Drop clues &amp; vote!
              </p>
            </div>
            <button
              type="button"
              disabled={!isHost}
              onClick={() => setSelectedGame('imposter')}
              className="w-full py-2 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 disabled:pointer-events-none text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              {isHost ? 'Select & Configure' : 'Host Picks'}
            </button>
          </div>

          {/* UNO */}
          <div className="bg-slate-900/80 border border-slate-800 hover:border-[#39FF14]/40 transition rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-white">UNO</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Classic 2–8 player card chaos with +2/+4 stacking, Wilds &amp; UNO callouts.
              </p>
            </div>
            <button
              type="button"
              disabled={!isHost}
              onClick={() => setSelectedGame('uno')}
              className="w-full py-2 px-3 rounded-xl bg-[#39FF14] hover:bg-[#52ff33] disabled:opacity-40 disabled:pointer-events-none text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              {isHost ? 'Select & Configure' : 'Host Picks'}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/85 border border-[#39FF14]/35 rounded-2xl p-5 neon-card space-y-5">
          {/* Setup Header */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedGame(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Games
            </button>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#39FF14]">
              {selectedGame === 'sketch'
                ? 'Sketch & Guess Setup'
                : selectedGame === 'imposter'
                  ? 'Guess the Imposter Setup'
                  : 'UNO Setup'}
            </span>
          </div>

          {/* Sketch & Guess Controls */}
          {selectedGame === 'sketch' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="flex flex-col gap-1.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-slate-400">Rounds</span>
                  <select
                    value={room.settings.sketchRounds}
                    onChange={(e) => onUpdateSettings({ sketchRounds: Number(e.target.value) })}
                    className="bg-transparent text-white font-semibold focus:outline-none"
                  >
                    <option value={1} className="bg-slate-900">1 Round</option>
                    <option value={2} className="bg-slate-900">2 Rounds</option>
                    <option value={3} className="bg-slate-900">3 Rounds</option>
                    <option value={4} className="bg-slate-900">4 Rounds</option>
                    <option value={5} className="bg-slate-900">5 Rounds</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-slate-400">Draw Timer</span>
                  <select
                    value={room.settings.sketchDrawTime}
                    onChange={(e) => onUpdateSettings({ sketchDrawTime: Number(e.target.value) })}
                    className="bg-transparent text-white font-semibold focus:outline-none"
                  >
                    <option value={45} className="bg-slate-900">45 seconds</option>
                    <option value={60} className="bg-slate-900">60 seconds</option>
                    <option value={75} className="bg-slate-900">75 seconds</option>
                    <option value={90} className="bg-slate-900">90 seconds</option>
                    <option value={120} className="bg-slate-900">120 seconds</option>
                  </select>
                </label>

                <label className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl p-3 cursor-pointer">
                  <div>
                    <div className="text-slate-200 font-semibold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      Sketch Chaos
                    </div>
                    <div className="text-[11px] text-slate-500">50% random chance: Invisible Ink, Tiny Brush, One-Stroke</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={room.settings.sketchChaosEnabled}
                    onChange={(e) => onUpdateSettings({ sketchChaosEnabled: e.target.checked })}
                    className="accent-[#39FF14] w-4 h-4 shrink-0"
                  />
                </label>
              </div>

              {/* Sketch Custom Words */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                <div className="font-medium text-slate-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                  Custom Friend Words ({room.customWords.sketchWords.length})
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newSketchWord}
                    onChange={(e) => setNewSketchWord(e.target.value)}
                    placeholder="Add an inside joke to draw..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={addSketchWord}
                    className="px-3 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {room.customWords.sketchWords.length === 0 && (
                    <span className="text-slate-500">No custom sketch words yet.</span>
                  )}
                  {room.customWords.sketchWords.map((w, i) => (
                    <span
                      key={`${w}_${i}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                    >
                      {w}
                      <button
                        type="button"
                        onClick={() => removeSketchWord(i)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Guess the Imposter Controls */}
          {selectedGame === 'imposter' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex flex-col gap-1.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-slate-400">Number of Imposters</span>
                  <select
                    value={room.settings.imposterCount}
                    onChange={(e) => onUpdateSettings({ imposterCount: Number(e.target.value) as 1 | 2 })}
                    className="bg-transparent text-white font-semibold focus:outline-none"
                  >
                    <option value={1} className="bg-slate-900">1 Imposter</option>
                    <option value={2} className="bg-slate-900">2 Imposters (when 6+ players)</option>
                  </select>
                </label>

                <label className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl p-3 cursor-pointer">
                  <div>
                    <div className="text-slate-200 font-semibold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                      Imposter Chaos Mode
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Random 20% chance that EVERYONE is the Imposter!
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={room.settings.imposterChaosEnabled}
                    onChange={(e) => onUpdateSettings({ imposterChaosEnabled: e.target.checked })}
                    className="accent-[#39FF14] w-4 h-4 shrink-0"
                  />
                </label>
              </div>

              {/* Imposter Custom Word Pairs */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                <div className="font-medium text-slate-300 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-rose-400" />
                    Custom Friend Word Pairs ({room.customWords.imposterPairs.length})
                  </span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    Mixed randomly — even host won&apos;t know when it appears
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={newImpWord}
                    onChange={(e) => setNewImpWord(e.target.value)}
                    placeholder="Secret Word"
                    className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    value={newImpDecoy}
                    onChange={(e) => setNewImpDecoy(e.target.value)}
                    placeholder="Imposter Decoy"
                    className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={newImpHint}
                      onChange={(e) => setNewImpHint(e.target.value)}
                      placeholder="Hint"
                      className="w-full min-w-0 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                    <button
                      type="button"
                      onClick={addImposterPair}
                      className="px-3 py-2 rounded-xl bg-rose-500 text-white font-semibold shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {room.customWords.imposterPairs.length === 0 && (
                    <span className="text-slate-500">No custom imposter pairs yet.</span>
                  )}
                  {room.customWords.imposterPairs.map((pair, i) => (
                    <div
                      key={`${pair.word}_${i}`}
                      className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300"
                    >
                      <span>
                        <strong>{pair.word}</strong> / {pair.decoy}{' '}
                        <span className="text-slate-500">({pair.hint})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeImposterPair(i)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* UNO Controls */}
          {selectedGame === 'uno' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl p-3 cursor-pointer">
                <div>
                  <div className="text-slate-200 font-semibold">+2 / +4 Stacking</div>
                  <div className="text-[11px] text-slate-500">
                    Allow passing draw penalties to the next player
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={room.settings.unoStackDraw}
                  onChange={(e) => onUpdateSettings({ unoStackDraw: e.target.checked })}
                  className="accent-[#39FF14] w-4 h-4 shrink-0"
                />
              </label>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col justify-center">
                <div className="text-slate-200 font-semibold">UNO! &amp; Catch Rule</div>
                <div className="text-[11px] text-slate-500">
                  Yell UNO at 1–2 cards or opponents can Catch you for +2 penalty cards!
                </div>
              </div>
            </div>
          )}

          {/* Launch Button */}
          <button
            type="button"
            disabled={connectedCount < 2}
            onClick={() => onStartGame(selectedGame)}
            className="w-full py-3 px-4 rounded-xl bg-[#39FF14] hover:bg-[#52ff33] disabled:opacity-40 disabled:pointer-events-none text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition neon-btn cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            {connectedCount < 2
              ? 'Waiting for at least 2 players...'
              : selectedGame === 'sketch'
                ? 'Start Sketch & Guess'
                : selectedGame === 'imposter'
                  ? 'Start Guess the Imposter'
                  : 'Start UNO'}
          </button>
        </div>
      )}
    </div>
  );
};
