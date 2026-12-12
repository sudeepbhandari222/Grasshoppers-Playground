import { Server, Socket } from 'socket.io';
import {
  ChatMessage,
  CustomWordPack,
  GameType,
  Player,
  ReactionEvent,
  RoomSettings,
  RoomStatePayload,
  SketchStroke,
  UnoColor,
} from './types.js';
import { getGlobalCustomWords, getLeaderboard, recordGameResult, saveGlobalCustomWords } from './store.js';
import {
  clearSketchTimer,
  createSketchGame,
  handleSketchGuess,
  selectSketchWord,
  serializeSketchForPlayer,
  SketchInternal,
} from './games/sketch.js';
import {
  castImposterVote,
  clearImposterTimer,
  createImposterGame,
  ImposterInternal,
  serializeImposterForPlayer,
  skipToVoting,
  submitImposterClue,
  submitImposterFinalGuess,
} from './games/imposter.js';
import {
  callUno,
  catchUno,
  createUnoGame,
  drawUnoCard,
  playUnoCard,
  serializeUnoForPlayer,
  UnoInternal,
} from './games/uno.js';

interface InternalPlayer extends Player {
  socketId: string | null;
}

interface Room {
  code: string;
  hostId: string;
  activeGame: GameType;
  players: Map<string, InternalPlayer>;
  settings: RoomSettings;
  customWords: CustomWordPack;
  sketch?: SketchInternal;
  imposter?: ImposterInternal;
  uno?: UnoInternal;
}

const CHARACTER_COLORS: Record<string, string> = {
  gungun: '#34d399',
  rivera: '#fb7185',
  ashika: '#c084fc',
  sudeep: '#3b82f6',
  sajan: '#22d3ee',
  prakriti: '#a3e635',
};

const AVATAR_COLORS = [
  '#a3e635', '#34d399', '#38bdf8', '#a78bfa', '#fb7185', '#fbbf24', '#2dd4bf', '#818cf8',
];

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateRoomCode(existing: Map<string, Room>): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 7).toUpperCase();
}

export class RoomManager {
  private rooms = new Map<string, Room>();
  private socketToSession = new Map<string, { roomCode: string; playerId: string }>();

  constructor(private io: Server) {}

  private getPlayersList(room: Room): Player[] {
    return Array.from(room.players.values()).map(({ socketId: _s, ...p }) => p);
  }

  private broadcastRoomState(room: Room): void {
    const players = this.getPlayersList(room);
    for (const p of room.players.values()) {
      if (!p.socketId || !p.connected) continue;
      const payload: RoomStatePayload = {
        code: room.code,
        hostId: room.hostId,
        activeGame: room.activeGame,
        players,
        settings: room.settings,
        customWords: room.customWords,
        sketch: room.activeGame === 'sketch' && room.sketch ? serializeSketchForPlayer(room.sketch, p.id) : undefined,
        imposter: room.activeGame === 'imposter' && room.imposter ? serializeImposterForPlayer(room.imposter, p.id) : undefined,
        uno: room.activeGame === 'uno' && room.uno ? serializeUnoForPlayer(room.uno, p.id, players) : undefined,
      };
      this.io.to(p.socketId).emit('room:state', payload);
    }
  }

  private sendSystemMessage(room: Room, text: string): void {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: 'system',
      senderName: "Grasshopper's Playground",
      senderColor: '#a3e635',
      text,
      timestamp: Date.now(),
      type: 'system',
    };
    this.io.to(room.code).emit('chat:message', msg);
  }

  private sendDirectMessage(room: Room, playerId: string, text: string, type: 'close-guess' | 'correct-guess'): void {
    const player = room.players.get(playerId);
    if (!player?.socketId) return;
    const msg: ChatMessage = {
      id: `dir_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: 'system',
      senderName: 'Hint',
      senderColor: '#fbbf24',
      text,
      timestamp: Date.now(),
      type,
    };
    this.io.to(player.socketId).emit('chat:message', msg);
  }

  private awardPoints(room: Room, playerId: string, points: number): void {
    const p = room.players.get(playerId);
    if (p) {
      p.sessionScore += points;
    }
  }

  private finishGame(
    room: Room,
    game: Exclude<GameType, 'lobby'>,
    scores: { name: string; points: number; isWinner: boolean }[]
  ): void {
    for (const s of scores) {
      if (s.isWinner) {
        for (const p of room.players.values()) {
          if (p.name === s.name) p.wins += 1;
        }
      }
    }
    recordGameResult(scores, game);
    this.io.to(room.code).emit('leaderboard:data', getLeaderboard());
  }

  private stopActiveGameTimers(room: Room): void {
    clearSketchTimer(room.sketch);
    clearImposterTimer(room.imposter);
  }

  registerSocket(socket: Socket): void {
    socket.on('room:create', (data: { playerId: string; name: string; characterId?: string }, ack?: (res: { ok: boolean; code?: string; error?: string }) => void) => {
      const name = (data.name ?? '').trim().slice(0, 18);
      if (!name) {
        ack?.({ ok: false, error: 'Please enter a nickname.' });
        return;
      }
      const code = generateRoomCode(this.rooms);
      const room: Room = {
        code,
        hostId: data.playerId,
        activeGame: 'lobby',
        players: new Map(),
        settings: {
          sketchRounds: 2,
          sketchDrawTime: 75,
          sketchChaosEnabled: true,
          unoStackDraw: true,
          imposterCount: 1,
          imposterChaosEnabled: false,
        },
        customWords: getGlobalCustomWords(),
      };
      const charColor = data.characterId ? CHARACTER_COLORS[data.characterId] : undefined;
      const player: InternalPlayer = {
        id: data.playerId,
        name,
        characterId: data.characterId,
        avatarColor: charColor ?? AVATAR_COLORS[0],
        isHost: true,
        connected: true,
        sessionScore: 0,
        wins: 0,
        socketId: socket.id,
      };
      room.players.set(player.id, player);
      this.rooms.set(code, room);
      this.socketToSession.set(socket.id, { roomCode: code, playerId: player.id });
      socket.join(code);

      ack?.({ ok: true, code });
      this.sendSystemMessage(room, `🦗 ${name} opened room ${code}.`);
      this.broadcastRoomState(room);
    });

    socket.on('room:join', (data: { code: string; playerId: string; name: string; characterId?: string }, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const code = (data.code ?? '').trim().toUpperCase();
      const name = (data.name ?? '').trim().slice(0, 18);
      const room = this.rooms.get(code);
      if (!room) {
        ack?.({ ok: false, error: 'Room not found. Check the code and try again.' });
        return;
      }
      if (!name) {
        ack?.({ ok: false, error: 'Please enter a nickname.' });
        return;
      }

      const charColor = data.characterId ? CHARACTER_COLORS[data.characterId] : undefined;
      const existing = room.players.get(data.playerId);
      if (existing) {
        existing.socketId = socket.id;
        existing.connected = true;
        existing.name = name;
        if (data.characterId) {
          existing.characterId = data.characterId;
          if (charColor) existing.avatarColor = charColor;
        }
        this.socketToSession.set(socket.id, { roomCode: code, playerId: existing.id });
        socket.join(code);
        ack?.({ ok: true });
        this.sendSystemMessage(room, `🔄 ${name} reconnected.`);
        this.broadcastRoomState(room);
        return;
      }

      if (room.players.size >= 10) {
        ack?.({ ok: false, error: 'Room is full (max 10 players).' });
        return;
      }

      const color = charColor ?? AVATAR_COLORS[room.players.size % AVATAR_COLORS.length];
      const player: InternalPlayer = {
        id: data.playerId,
        name,
        characterId: data.characterId,
        avatarColor: color,
        isHost: room.hostId === data.playerId,
        connected: true,
        sessionScore: 0,
        wins: 0,
        socketId: socket.id,
      };
      room.players.set(player.id, player);
      this.socketToSession.set(socket.id, { roomCode: code, playerId: player.id });
      socket.join(code);

      ack?.({ ok: true });
      this.sendSystemMessage(room, `👋 ${name} jumped into the Playground.`);
      this.broadcastRoomState(room);
    });

    socket.on('room:equip-character', (characterId: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      const player = room?.players.get(session.playerId);
      if (!room || !player) return;
      player.characterId = characterId;
      if (CHARACTER_COLORS[characterId]) {
        player.avatarColor = CHARACTER_COLORS[characterId];
      }
      this.broadcastRoomState(room);
    });

    socket.on('room:update-settings', (settings: Partial<RoomSettings>) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room || room.hostId !== session.playerId) return;
      room.settings = { ...room.settings, ...settings };
      this.broadcastRoomState(room);
    });

    socket.on('room:update-custom-words', (pack: CustomWordPack) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room || room.hostId !== session.playerId) return;
      room.customWords = {
        sketchWords: pack.sketchWords.map((w) => w.trim()).filter(Boolean),
        imposterPairs: pack.imposterPairs.filter((p) => p.word.trim() && p.decoy.trim() && p.hint.trim()),
      };
      saveGlobalCustomWords(room.customWords);
      this.sendSystemMessage(room, '✨ Custom friend word pack updated!');
      this.broadcastRoomState(room);
    });

    socket.on('room:start-game', (game: Exclude<GameType, 'lobby'>) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room || room.hostId !== session.playerId) return;

      const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
      if (connectedCount < 2) {
        this.sendSystemMessage(room, '⚠️ Need at least 2 connected players to start!');
        return;
      }

      this.stopActiveGameTimers(room);
      room.activeGame = game;

      if (game === 'sketch') {
        room.sketch = createSketchGame({
          getPlayers: () => this.getPlayersList(room),
          getSettings: () => room.settings,
          getCustomSketchWords: () => room.customWords.sketchWords,
          broadcastState: () => this.broadcastRoomState(room),
          sendSystemMessage: (t) => this.sendSystemMessage(room, t),
          sendDirectMessage: (pid, t, type) => this.sendDirectMessage(room, pid, t, type),
          awardPoints: (pid, pts) => this.awardPoints(room, pid, pts),
          finishGame: (g, scores) => this.finishGame(room, g, scores),
        });
      } else if (game === 'imposter') {
        room.imposter = createImposterGame({
          getPlayers: () => this.getPlayersList(room),
          getSettings: () => room.settings,
          getCustomImposterPairs: () => room.customWords.imposterPairs,
          broadcastState: () => this.broadcastRoomState(room),
          sendSystemMessage: (t) => this.sendSystemMessage(room, t),
          awardPoints: (pid, pts) => this.awardPoints(room, pid, pts),
          finishGame: (g, scores) => this.finishGame(room, g, scores),
        });
      } else if (game === 'uno') {
        room.uno = createUnoGame({
          getPlayers: () => this.getPlayersList(room),
          getSettings: () => room.settings,
          broadcastState: () => this.broadcastRoomState(room),
          sendSystemMessage: (t) => this.sendSystemMessage(room, t),
          awardPoints: (pid, pts) => this.awardPoints(room, pid, pts),
          finishGame: (g, scores) => this.finishGame(room, g, scores),
        });
      }
      this.broadcastRoomState(room);
    });

    socket.on('room:return-lobby', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room || room.hostId !== session.playerId) return;
      this.stopActiveGameTimers(room);
      room.activeGame = 'lobby';
      room.sketch = undefined;
      room.imposter = undefined;
      room.uno = undefined;
      this.sendSystemMessage(room, "🦗 Returned to Grasshopper's Playground.");
      this.broadcastRoomState(room);
    });

    socket.on('room:leave', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      this.socketToSession.delete(socket.id);
      socket.leave(session.roomCode);

      const room = this.rooms.get(session.roomCode);
      if (!room) return;
      const player = room.players.get(session.playerId);
      if (!player) return;

      room.players.delete(session.playerId);
      if (room.players.size === 0) {
        this.stopActiveGameTimers(room);
        this.rooms.delete(room.code);
        return;
      }

      if (room.hostId === session.playerId) {
        const nextHost = Array.from(room.players.values()).find((p) => p.connected) ?? Array.from(room.players.values())[0];
        if (nextHost) {
          room.hostId = nextHost.id;
          nextHost.isHost = true;
          this.sendSystemMessage(room, `👑 ${nextHost.name} is now the host.`);
        }
      }

      this.sendSystemMessage(room, `👋 ${player.name} left the room.`);
      this.broadcastRoomState(room);
    });

    // Chat & Sketch guessing
    socket.on('chat:send', (text: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room) return;
      const player = room.players.get(session.playerId);
      if (!player) return;

      const cleaned = (text ?? '').trim().slice(0, 200);
      if (!cleaned) return;

      if (room.activeGame === 'sketch' && room.sketch) {
        const wasSecretGuess = handleSketchGuess(room.sketch, player, cleaned, {
          getPlayers: () => this.getPlayersList(room),
          getSettings: () => room.settings,
          getCustomSketchWords: () => room.customWords.sketchWords,
          broadcastState: () => this.broadcastRoomState(room),
          sendSystemMessage: (t) => this.sendSystemMessage(room, t),
          sendDirectMessage: (pid, t, type) => this.sendDirectMessage(room, pid, t, type),
          awardPoints: (pid, pts) => this.awardPoints(room, pid, pts),
          finishGame: (g, scores) => this.finishGame(room, g, scores),
        });
        if (wasSecretGuess) return;
      }

      const msg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: player.id,
        senderName: player.name,
        senderColor: player.avatarColor,
        text: cleaned,
        timestamp: Date.now(),
        type: 'chat',
      };
      this.io.to(room.code).emit('chat:message', msg);
    });

    socket.on('chat:reaction', (emoji: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      const player = room?.players.get(session.playerId);
      if (!room || !player) return;

      const allowed = ['👏', '😂', '💀', '🔥', '😱', '❤️'];
      if (!allowed.includes(emoji)) return;

      const evt: ReactionEvent = {
        id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderName: player.name,
        emoji,
        timestamp: Date.now(),
      };
      this.io.to(room.code).emit('chat:reaction', evt);
    });

    // Sketch events
    socket.on('sketch:choose-word', (word: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.sketch) return;
      selectSketchWord(room.sketch, session.playerId, word, {
        getPlayers: () => this.getPlayersList(room),
        getSettings: () => room.settings,
        getCustomSketchWords: () => room.customWords.sketchWords,
        broadcastState: () => this.broadcastRoomState(room),
        sendSystemMessage: (t) => this.sendSystemMessage(room, t),
        sendDirectMessage: (pid, t, type) => this.sendDirectMessage(room, pid, t, type),
        awardPoints: (pid, pts) => this.awardPoints(room, pid, pts),
        finishGame: (g, scores) => this.finishGame(room, g, scores),
      });
    });

    socket.on('sketch:stroke', (stroke: SketchStroke) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.sketch || room.sketch.phase !== 'drawing' || room.sketch.drawerId !== session.playerId) return;
      room.sketch.strokes.push(stroke);
      socket.to(room.code).emit('sketch:stroke', stroke);
    });

    socket.on('sketch:clear', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.sketch || room.sketch.drawerId !== session.playerId) return;
      room.sketch.strokes = [];
      this.io.to(room.code).emit('sketch:clear');
    });

    socket.on('sketch:undo', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.sketch || room.sketch.drawerId !== session.playerId) return;
      room.sketch.strokes.pop();
      this.io.to(room.code).emit('sketch:strokes-sync', room.sketch.strokes);
    });

    // Imposter events
    const impCallbacks = (room: Room) => ({
      getPlayers: () => this.getPlayersList(room),
      getSettings: () => room.settings,
      getCustomImposterPairs: () => room.customWords.imposterPairs,
      broadcastState: () => this.broadcastRoomState(room),
      sendSystemMessage: (t: string) => this.sendSystemMessage(room, t),
      awardPoints: (pid: string, pts: number) => this.awardPoints(room, pid, pts),
      finishGame: (g: 'imposter', scores: { name: string; points: number; isWinner: boolean }[]) =>
        this.finishGame(room, g, scores),
    });

    socket.on('imposter:submit-clue', (clue: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      const player = room?.players.get(session.playerId);
      if (!room?.imposter || !player) return;
      submitImposterClue(room.imposter, player.id, player.name, clue, impCallbacks(room));
    });

    socket.on('imposter:skip-discussion', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.imposter || room.hostId !== session.playerId) return;
      skipToVoting(room.imposter, impCallbacks(room));
    });

    socket.on('imposter:vote', (targetId: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.imposter) return;
      castImposterVote(room.imposter, session.playerId, targetId, impCallbacks(room));
    });

    socket.on('imposter:final-guess', (guess: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.imposter) return;
      submitImposterFinalGuess(room.imposter, session.playerId, guess, impCallbacks(room));
    });

    socket.on('imposter:next-round', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.imposter || room.hostId !== session.playerId) return;
      clearImposterTimer(room.imposter);
      room.imposter = createImposterGame(impCallbacks(room), room.imposter.round + 1);
    });

    // UNO events
    const unoCallbacks = (room: Room) => ({
      getPlayers: () => this.getPlayersList(room),
      getSettings: () => room.settings,
      broadcastState: () => this.broadcastRoomState(room),
      sendSystemMessage: (t: string) => this.sendSystemMessage(room, t),
      awardPoints: (pid: string, pts: number) => this.awardPoints(room, pid, pts),
      finishGame: (g: 'uno', scores: { name: string; points: number; isWinner: boolean }[]) =>
        this.finishGame(room, g, scores),
    });

    socket.on('uno:play-card', (data: { cardId: string; chosenColor?: UnoColor }) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.uno) return;
      playUnoCard(room.uno, session.playerId, data.cardId, data.chosenColor, unoCallbacks(room));
    });

    socket.on('uno:draw-card', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.uno) return;
      drawUnoCard(room.uno, session.playerId, unoCallbacks(room));
    });

    socket.on('uno:call-uno', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.uno) return;
      callUno(room.uno, session.playerId, unoCallbacks(room));
    });

    socket.on('uno:catch-uno', (targetId: string) => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      const room = this.rooms.get(session.roomCode);
      if (!room?.uno) return;
      catchUno(room.uno, session.playerId, targetId, unoCallbacks(room));
    });

    socket.on('leaderboard:fetch', () => {
      socket.emit('leaderboard:data', getLeaderboard());
    });

    socket.on('disconnect', () => {
      const session = this.socketToSession.get(socket.id);
      if (!session) return;
      this.socketToSession.delete(socket.id);
      const room = this.rooms.get(session.roomCode);
      if (!room) return;
      const player = room.players.get(session.playerId);
      if (player && player.socketId === socket.id) {
        player.connected = false;
        player.socketId = null;
        this.sendSystemMessage(room, `⚡ ${player.name} disconnected (seat saved).`);
        this.broadcastRoomState(room);
      }
    });
  }
}
