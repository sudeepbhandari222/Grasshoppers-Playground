import { io, Socket } from 'socket.io-client';

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.PROD ? 'https://clubhouse-server.onrender.com' : undefined);

export const socket: Socket = io(SERVER_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 800,
});

const PLAYER_ID_KEY = 'clubhouse_player_id';
const PLAYER_NAME_KEY = 'clubhouse_player_name';
const PLAYER_CHAR_KEY = 'grassp_character_id';

export function getOrCreatePlayerId(): string {
  let id = localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `p_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function getSavedPlayerName(): string {
  return localStorage.getItem(PLAYER_NAME_KEY) ?? '';
}

export function savePlayerName(name: string): void {
  localStorage.setItem(PLAYER_NAME_KEY, name);
}

export function getSavedCharacterId(): string {
  return localStorage.getItem(PLAYER_CHAR_KEY) ?? 'gungun';
}

export function saveCharacterId(characterId: string): void {
  localStorage.setItem(PLAYER_CHAR_KEY, characterId);
}
