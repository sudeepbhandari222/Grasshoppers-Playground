import React, { useState } from 'react';
import { RotateCw, RotateCcw, AlertCircle } from 'lucide-react';
import { UnoCard, UnoColor, UnoState } from '../../types';
import { socket } from '../../socket';

interface UnoGameProps {
  uno: UnoState;
  myPlayerId: string;
  isHost: boolean;
  onReturnLobby: () => void;
}

const COLOR_STYLES: Record<UnoColor | 'wild', string> = {
  red: 'bg-rose-600 border-rose-400 text-white',
  blue: 'bg-sky-600 border-sky-400 text-white',
  green: 'bg-emerald-600 border-emerald-400 text-white',
  yellow: 'bg-amber-400 border-amber-200 text-slate-950',
  wild: 'bg-slate-800 border-slate-500 text-white',
};

const ACTIVE_DOT: Record<UnoColor, string> = {
  red: 'bg-rose-500',
  blue: 'bg-sky-500',
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
};

function formatCardLabel(value: UnoCard['value']): string {
  if (value === 'skip') return '⊘';
  if (value === 'reverse') return '⇄';
  if (value === 'draw2') return '+2';
  if (value === 'wild') return 'WILD';
  if (value === 'wild4') return '+4';
  return value;
}

function isPlayable(uno: UnoState, card: UnoCard): boolean {
  if (uno.pendingDraw > 0) {
    if (!uno.stackDrawEnabled) return false;
    if (uno.topCard.value === 'draw2' && card.value === 'draw2') return true;
    if (uno.topCard.value === 'wild4' && card.value === 'wild4') return true;
    return false;
  }
  if (card.color === 'wild') return true;
  return card.color === uno.activeColor || card.value === uno.topCard.value;
}

export const UnoGame: React.FC<UnoGameProps> = ({
  uno,
  myPlayerId,
  isHost,
  onReturnLobby,
}) => {
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);
  const isMyTurn = uno.phase === 'playing' && uno.currentPlayerId === myPlayerId;
  const winner = uno.players.find((p) => p.id === uno.winnerId);

  const handleCardClick = (card: UnoCard) => {
    if (!isMyTurn || !isPlayable(uno, card)) return;
    if (card.color === 'wild') {
      setPendingWildCardId(card.id);
    } else {
      socket.emit('uno:play-card', { cardId: card.id });
    }
  };

  const handlePickWildColor = (color: UnoColor) => {
    if (!pendingWildCardId) return;
    socket.emit('uno:play-card', { cardId: pendingWildCardId, chosenColor: color });
    setPendingWildCardId(null);
  };

  if (uno.phase === 'game-end') {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
        <h2 className="text-2xl font-bold text-emerald-400">
          🏆 {winner?.name ?? 'Someone'} Won UNO!
        </h2>
        <p className="text-sm text-slate-400">{uno.lastActionText}</p>
        {isHost && (
          <button
            type="button"
            onClick={onReturnLobby}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            Back to Clubhouse
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Opponents strip */}
      <div className="flex flex-wrap gap-2">
        {uno.players.map((p) => {
          const isTurn = p.id === uno.currentPlayerId;
          const canCatch = p.id !== myPlayerId && p.cardCount === 1 && !p.calledUno;
          return (
            <div
              key={p.id}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition ${
                isTurn
                  ? 'bg-slate-800 border-emerald-500 text-white shadow-sm'
                  : 'bg-slate-900/70 border-slate-800 text-slate-300'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.avatarColor }} />
              <span className="font-medium">{p.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-950 font-mono text-[11px] text-slate-300">
                {p.cardCount}
              </span>
              {p.calledUno && p.cardCount <= 2 && (
                <span className="text-[10px] font-bold text-amber-400">UNO!</span>
              )}
              {canCatch && (
                <button
                  type="button"
                  onClick={() => socket.emit('uno:catch-uno', p.id)}
                  className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold cursor-pointer animate-pulse"
                >
                  CATCH!
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Center Table */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col items-center gap-4">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            {uno.direction === 1 ? <RotateCw className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
            {uno.direction === 1 ? 'Clockwise' : 'Counter-clockwise'}
          </span>
          <span>·</span>
          <span className="flex items-center gap-1.5 font-medium text-white">
            Color:
            <span className={`w-3 h-3 rounded-full ${ACTIVE_DOT[uno.activeColor]}`} />
            <span className="uppercase">{uno.activeColor}</span>
          </span>
        </div>

        <div className="flex items-center justify-center gap-5">
          {/* Draw Pile */}
          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => socket.emit('uno:draw-card')}
            className={`w-20 h-28 rounded-2xl border-2 border-slate-700 bg-slate-950 flex flex-col items-center justify-center gap-1 shadow-lg transition ${
              isMyTurn
                ? 'hover:border-sky-400 hover:-translate-y-0.5 cursor-pointer'
                : 'opacity-60 cursor-not-allowed'
            }`}
          >
            <span className="text-xs font-bold tracking-wider text-slate-300">
              {uno.pendingDraw > 0 ? `DRAW +${uno.pendingDraw}` : 'DRAW'}
            </span>
            <span className="text-[10px] text-slate-500">Tap deck</span>
          </button>

          {/* Top Discard Card */}
          <div
            className={`w-22 h-30 rounded-2xl border-2 flex flex-col items-center justify-center shadow-xl ${
              COLOR_STYLES[uno.topCard.color]
            }`}
          >
            <span className="text-2xl font-black tracking-tight">
              {formatCardLabel(uno.topCard.value)}
            </span>
          </div>
        </div>

        <div className="text-xs text-slate-300 text-center min-h-[1rem]">
          {uno.lastActionText}
        </div>

        {uno.pendingDraw > 0 && isMyTurn && (
          <div className="flex items-center gap-1.5 text-xs text-rose-400 font-medium">
            <AlertCircle className="w-3.5 h-3.5" />
            {uno.stackDrawEnabled
              ? `Stack a matching draw card or tap DRAW +${uno.pendingDraw}`
              : `Tap DRAW +${uno.pendingDraw} to take cards`}
          </div>
        )}
      </div>

      {/* My Hand & UNO Button */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${isMyTurn ? 'text-emerald-400' : 'text-slate-400'}`}>
            {isMyTurn ? '✨ Your Turn — Tap a highlighted card' : 'Waiting for your turn...'}
          </span>
          {uno.myHand.length <= 2 && (
            <button
              type="button"
              onClick={() => socket.emit('uno:call-uno')}
              className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs tracking-wide cursor-pointer"
            >
              YELL UNO!
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-1">
          {uno.myHand.map((card) => {
            const playable = isMyTurn && isPlayable(uno, card);
            return (
              <button
                key={card.id}
                type="button"
                disabled={!playable}
                onClick={() => handleCardClick(card)}
                className={`shrink-0 w-16 h-24 rounded-xl border-2 flex items-center justify-center font-black text-lg shadow transition ${
                  COLOR_STYLES[card.color]
                } ${
                  playable
                    ? 'hover:-translate-y-2 ring-2 ring-white/70 cursor-pointer'
                    : 'opacity-45 cursor-not-allowed'
                }`}
              >
                {formatCardLabel(card.value)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Wild Color Picker Modal */}
      {pendingWildCardId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 w-full max-w-xs text-center">
            <h3 className="font-semibold text-white">Choose Wild Color</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(['red', 'blue', 'green', 'yellow'] as UnoColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handlePickWildColor(c)}
                  className={`py-3 rounded-xl font-bold uppercase text-sm border-2 cursor-pointer ${COLOR_STYLES[c]}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPendingWildCardId(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
