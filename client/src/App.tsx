import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Home, Trophy, MessageSquare, LogOut } from 'lucide-react';
import {
  ChatMessage,
  CustomWordPack,
  GameType,
  LeaderboardEntry,
  ReactionEvent,
  RoomSettings,
  RoomStatePayload,
} from './types';
import { GrasshopperLogo } from './components/GrasshopperLogo';
import {
  getOrCreatePlayerId,
  getSavedCharacterId,
  getSavedPlayerName,
  saveCharacterId,
  savePlayerName,
  socket,
} from './socket';
import { HomeScreen } from './components/HomeScreen';
import { Lobby } from './components/Lobby';
import { ChatPanel } from './components/ChatPanel';
import { LeaderboardModal } from './components/LeaderboardModal';
import { SketchGame } from './components/games/SketchGame';
import { ImposterGame } from './components/games/ImposterGame';
import { UnoGame } from './components/games/UnoGame';

export function App() {
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const initialInviteCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').trim().toUpperCase();
  }, []);

  const [connected, setConnected] = useState(socket.connected);
  const [room, setRoom] = useState<RoomStatePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(true);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      socket.emit('leaderboard:fetch');
      // Auto-rejoin if we were already in a room before a mobile sleep/reconnect
      setRoom((currentRoom) => {
        if (currentRoom) {
          const savedName = getSavedPlayerName() || 'Player';
          const savedChar = getSavedCharacterId();
          socket.emit('room:join', { code: currentRoom.code, playerId, name: savedName, characterId: savedChar });
        }
        return currentRoom;
      });
    };
    const onDisconnect = () => setConnected(false);
    const onRoomState = (payload: RoomStatePayload) => {
      setRoom(payload);
      setError(null);
    };
    const onChatMessage = (msg: ChatMessage) => {
      setMessages((prev) => [...prev.slice(-120), msg]);
    };
    const onReaction = (evt: ReactionEvent) => {
      setReactions((prev) => [...prev.slice(-6), evt]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== evt.id));
      }, 1850);
    };
    const onLeaderboard = (entries: LeaderboardEntry[]) => {
      setLeaderboard(entries);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoomState);
    socket.on('chat:message', onChatMessage);
    socket.on('chat:reaction', onReaction);
    socket.on('leaderboard:data', onLeaderboard);

    if (socket.connected) {
      socket.emit('leaderboard:fetch');
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoomState);
      socket.off('chat:message', onChatMessage);
      socket.off('chat:reaction', onReaction);
      socket.off('leaderboard:data', onLeaderboard);
    };
  }, [playerId]);

  const handleCreateRoom = (name: string, characterId: string) => {
    savePlayerName(name);
    saveCharacterId(characterId);
    setError(null);
    socket.emit('room:create', { playerId, name, characterId }, (res: { ok: boolean; code?: string; error?: string }) => {
      if (!res.ok) setError(res.error ?? 'Could not create room.');
    });
  };

  const handleJoinRoom = (name: string, code: string, characterId: string) => {
    savePlayerName(name);
    saveCharacterId(characterId);
    setError(null);
    socket.emit('room:join', { code, playerId, name, characterId }, (res: { ok: boolean; error?: string }) => {
      if (!res.ok) setError(res.error ?? 'Could not join room.');
    });
  };

  const handleCopyInvite = async () => {
    if (!room) return;
    const url = `${window.location.origin}/?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // Fallback if clipboard blocked
      window.prompt('Copy invite link:', url);
    }
  };

  const handleLeaveRoom = () => {
    socket.emit('room:leave');
    setRoom(null);
    setMessages([]);
    setReactions([]);
  };

  const openLeaderboard = () => {
    socket.emit('leaderboard:fetch');
    setShowLeaderboard(true);
  };

  if (!room) {
    return (
      <>
        <HomeScreen
          initialName={getSavedPlayerName()}
          initialCharacterId={getSavedCharacterId()}
          initialCode={initialInviteCode}
          connected={connected}
          error={error}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onOpenLeaderboard={openLeaderboard}
        />
        <LeaderboardModal
          isOpen={showLeaderboard}
          onClose={() => setShowLeaderboard(false)}
          allTimeEntries={leaderboard}
        />
      </>
    );
  }

  const isHost = room.hostId === playerId;
  const chatPlaceholder =
    room.activeGame === 'sketch' && room.sketch?.phase === 'drawing' && room.sketch.drawerId !== playerId
      ? 'Type your guess here...'
      : 'Chat with friends...';

  return (
    <div className="min-h-full flex flex-col playground-bg">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#39FF14]/20 bg-slate-950/90 backdrop-blur-md px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <GrasshopperLogo className="w-7 h-7 drop-shadow-[0_0_8px_rgba(57,255,20,0.45)]" />
            <span className="font-bold text-white tracking-tight text-sm sm:text-base">
              Grasshopper&apos;s <span className="text-[#39FF14]">Playground</span>
            </span>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-[#39FF14]/35 text-xs font-mono text-[#39FF14] transition cursor-pointer"
              title="Copy Invite Link"
            >
              <span>{room.code}</span>
              {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isHost && room.activeGame !== 'lobby' && (
              <button
                type="button"
                onClick={() => socket.emit('room:return-lobby')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 transition cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lobby</span>
              </button>
            )}
            <button
              type="button"
              onClick={openLeaderboard}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-amber-400 transition cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Party Cup</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileChatOpen((v) => !v)}
              className="lg:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/40 text-xs font-medium text-slate-300 hover:text-rose-300 transition cursor-pointer"
              title="Leave Room & Return to Home"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 flex flex-col lg:flex-row gap-4 min-h-0">
        <section className="flex-1 min-w-0">
          {room.activeGame === 'lobby' && (
            <Lobby
              room={room}
              myPlayerId={playerId}
              onStartGame={(g: Exclude<GameType, 'lobby'>) => socket.emit('room:start-game', g)}
              onUpdateSettings={(s: Partial<RoomSettings>) => socket.emit('room:update-settings', s)}
              onUpdateCustomWords={(pack: CustomWordPack) => socket.emit('room:update-custom-words', pack)}
            />
          )}

          {room.activeGame === 'sketch' && room.sketch && (
            <SketchGame
              sketch={room.sketch}
              players={room.players}
              myPlayerId={playerId}
              isHost={isHost}
              onReturnLobby={() => socket.emit('room:return-lobby')}
            />
          )}

          {room.activeGame === 'imposter' && room.imposter && (
            <ImposterGame
              imposter={room.imposter}
              players={room.players}
              myPlayerId={playerId}
              isHost={isHost}
              onReturnLobby={() => socket.emit('room:return-lobby')}
            />
          )}

          {room.activeGame === 'uno' && room.uno && (
            <UnoGame
              uno={room.uno}
              myPlayerId={playerId}
              isHost={isHost}
              onReturnLobby={() => socket.emit('room:return-lobby')}
            />
          )}
        </section>

        {/* Unified Text Chat & Reactions Sidebar */}
        <aside
          className={`w-full lg:w-80 xl:w-96 shrink-0 flex flex-col ${
            mobileChatOpen ? 'h-72 lg:h-[calc(100vh-5.5rem)]' : 'hidden lg:flex lg:h-[calc(100vh-5.5rem)]'
          }`}
        >
          <ChatPanel
            messages={messages}
            reactions={reactions}
            onSendMessage={(text) => socket.emit('chat:send', text)}
            onSendReaction={(emoji) => socket.emit('chat:reaction', emoji)}
            placeholder={chatPlaceholder}
          />
        </aside>
      </main>

      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        sessionPlayers={room.players}
        allTimeEntries={leaderboard}
      />
    </div>
  );
}

export default App;
