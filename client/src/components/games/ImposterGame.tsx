import React, { useState } from 'react';
import { Eye, EyeOff, Clock, ShieldCheck, AlertTriangle, Vote, Send } from 'lucide-react';
import { ImposterState, Player } from '../../types';
import { socket } from '../../socket';

interface ImposterGameProps {
  imposter: ImposterState;
  players: Player[];
  myPlayerId: string;
  isHost: boolean;
  onReturnLobby: () => void;
}

export const ImposterGame: React.FC<ImposterGameProps> = ({
  imposter,
  players,
  myPlayerId,
  isHost,
  onReturnLobby,
}) => {
  const [hideCard, setHideCard] = useState(false);
  const [clueInput, setClueInput] = useState('');
  const [finalGuessInput, setFinalGuessInput] = useState('');

  const isImposter = imposter.myRole === 'imposter';
  const currentTurnId = imposter.turnOrder[imposter.currentTurnIndex];
  const currentTurnPlayer = players.find((p) => p.id === currentTurnId);
  const isMyClueTurn = imposter.phase === 'clues' && currentTurnId === myPlayerId;
  const hasVoted = imposter.votedPlayerIds.includes(myPlayerId);

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clueInput.trim()) return;
    socket.emit('imposter:submit-clue', clueInput.trim());
    setClueInput('');
  };

  const handleFinalGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalGuessInput.trim()) return;
    socket.emit('imposter:final-guess', finalGuessInput.trim());
    setFinalGuessInput('');
  };

  return (
    <div className="space-y-4">
      {/* Phase & Timer Header */}
      <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
            Round {imposter.round}
          </span>
          <span className="text-slate-400 capitalize">
            {imposter.phase.replace('-', ' ')}
          </span>
        </div>
        {imposter.timeLeft > 0 && (
          <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-amber-400">
            <Clock className="w-3.5 h-3.5" />
            {imposter.timeLeft}s
          </div>
        )}
      </div>

      {/* Secret Role & Word Card */}
      <div
        className={`rounded-2xl border p-4 transition ${
          isImposter
            ? 'bg-rose-950/30 border-rose-500/30'
            : 'bg-sky-950/30 border-sky-500/30'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
            {isImposter ? (
              <span className="text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> You are the Imposter
              </span>
            ) : (
              <span className="text-sky-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> You are Innocent
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setHideCard((v) => !v)}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            {hideCard ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {hideCard ? 'Show' : 'Hide'}
          </button>
        </div>

        {hideCard ? (
          <div className="py-3 text-center text-xs text-slate-500">
            Card hidden — tap Show to peek
          </div>
        ) : (
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xs text-slate-400 block">
                {isImposter ? 'Your Decoy Word' : 'Secret Word'}
              </span>
              <span className="text-2xl font-bold text-white">{imposter.myWord}</span>
            </div>
            {isImposter && imposter.myHint && (
              <div className="text-right">
                <span className="text-xs text-rose-300/70 block">Category Hint</span>
                <span className="text-sm font-semibold text-rose-300">{imposter.myHint}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Clue Board */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Clue Board
          </h3>
          {imposter.phase === 'clues' && currentTurnPlayer && (
            <span className="text-xs text-amber-300 font-medium">
              {isMyClueTurn ? 'Your turn to give a clue!' : `${currentTurnPlayer.name} is typing...`}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {imposter.clues.map((c, idx) => (
            <div
              key={`${c.playerId}_${idx}`}
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-sm"
            >
              <span className="text-slate-400 text-xs">{c.playerName}</span>
              <span className="font-semibold text-white">{c.clue}</span>
            </div>
          ))}
          {imposter.clues.length === 0 && (
            <p className="text-xs text-slate-500 col-span-full">Clues will appear here as each player submits one.</p>
          )}
        </div>

        {isMyClueTurn && (
          <form onSubmit={handleClueSubmit} className="flex gap-2 pt-1">
            <input
              type="text"
              maxLength={32}
              value={clueInput}
              onChange={(e) => setClueInput(e.target.value)}
              placeholder="Enter a 1-word clue..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-sky-500/60 text-sm text-white focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={!clueInput.trim()}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Submit
            </button>
          </form>
        )}
      </div>

      {/* Discussion Phase */}
      {imposter.phase === 'discussion' && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-300">
            Debate in chat! Who sounds suspicious?
          </div>
          {isHost && (
            <button
              type="button"
              onClick={() => socket.emit('imposter:skip-discussion')}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              Start Voting Now
            </button>
          )}
        </div>
      )}

      {/* Voting Phase */}
      {imposter.phase === 'voting' && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Vote className="w-3.5 h-3.5" /> Vote for the Imposter
            </h3>
            <span className="text-xs text-slate-400">
              {imposter.votedPlayerIds.length}/{players.filter((p) => p.connected).length} voted
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {players.filter((p) => p.connected).map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={hasVoted}
                onClick={() => socket.emit('imposter:vote', p.id)}
                className="px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/50 disabled:opacity-50 text-sm font-medium text-white transition cursor-pointer"
              >
                {p.name}
              </button>
            ))}
            <button
              type="button"
              disabled={hasVoted}
              onClick={() => socket.emit('imposter:vote', 'skip')}
              className="px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 disabled:opacity-50 text-sm font-medium text-slate-400 transition cursor-pointer"
            >
              Skip Vote
            </button>
          </div>
          {hasVoted && (
            <p className="text-xs text-emerald-400">Vote locked in! Waiting for others...</p>
          )}
        </div>
      )}

      {/* Imposter Last-Chance Guess */}
      {imposter.phase === 'imposter-guess' && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-rose-300">
            Imposter Caught — Last Chance to Steal the Win!
          </h3>
          {isImposter && imposter.ejectedPlayerId === myPlayerId ? (
            <form onSubmit={handleFinalGuess} className="flex gap-2">
              <input
                type="text"
                value={finalGuessInput}
                onChange={(e) => setFinalGuessInput(e.target.value)}
                placeholder="Type the Innocents' secret word..."
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-rose-500 text-sm text-white focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer"
              >
                Steal Win
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-300">
              The caught Imposter is guessing the secret word...
            </p>
          )}
        </div>
      )}

      {/* Round End */}
      {imposter.phase === 'round-end' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 text-center space-y-4">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider text-slate-400">Round Result</span>
            {imposter.isAllImposterChaos && (
              <div className="inline-block px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold mb-1">
                🤯 CHAOS ROUND: EVERYONE WAS AN IMPOSTER!
              </div>
            )}
            <h3 className={`text-2xl font-bold ${imposter.winner === 'innocents' ? 'text-sky-400' : 'text-rose-400'}`}>
              {imposter.winner === 'innocents' ? 'Innocents Win!' : 'Imposter Wins!'}
            </h3>
            <p className="text-sm text-slate-300">
              Secret Word: <strong className="text-white">{imposter.secretWord}</strong>
            </p>
            <p className="text-xs text-slate-400">
              Imposter(s):{' '}
              {players
                .filter((p) => imposter.imposterIds?.includes(p.id))
                .map((p) => p.name)
                .join(', ')}
            </p>
          </div>

          {isHost && (
            <div className="flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => socket.emit('imposter:next-round')}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer"
              >
                Next Round
              </button>
              <button
                type="button"
                onClick={onReturnLobby}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
              >
                Back to Clubhouse
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
