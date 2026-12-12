export type GameType = 'lobby' | 'sketch' | 'imposter' | 'uno';

export interface Player {
  id: string;
  name: string;
  characterId?: string;
  avatarColor: string;
  isHost: boolean;
  connected: boolean;
  sessionScore: number;
  wins: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
  type: 'chat' | 'system' | 'correct-guess' | 'close-guess';
}

export interface ReactionEvent {
  id: string;
  senderName: string;
  emoji: string;
  timestamp: number;
}

export interface ImposterWordPair {
  word: string;
  decoy: string;
  hint: string;
}

export interface CustomWordPack {
  sketchWords: string[];
  imposterPairs: ImposterWordPair[];
}

export type ChaosModifier = 'none' | 'invisible-ink' | 'tiny-canvas' | 'one-stroke';

export interface SketchStroke {
  points: { x: number; y: number }[];
  color: string;
  size: number;
  isEraser?: boolean;
}

export interface SketchState {
  phase: 'choosing' | 'drawing' | 'round-end' | 'game-end';
  round: number;
  maxRounds: number;
  drawerId: string;
  drawerName: string;
  wordLength: number;
  maskedWord: string;
  wordChoices?: string[];
  secretWord?: string;
  guessedPlayerIds: string[];
  chaosModifier: ChaosModifier;
  timeLeft: number;
  roundScores: Record<string, number>;
  strokes: SketchStroke[];
}

export interface ImposterClue {
  playerId: string;
  playerName: string;
  clue: string;
}

export interface ImposterState {
  phase: 'role-reveal' | 'clues' | 'discussion' | 'voting' | 'imposter-guess' | 'round-end';
  round: number;
  turnOrder: string[];
  currentTurnIndex: number;
  clues: ImposterClue[];
  votedPlayerIds: string[];
  voteCounts?: Record<string, number>;
  myRole?: 'innocent' | 'imposter';
  myWord?: string;
  myHint?: string;
  timeLeft: number;
  ejectedPlayerId?: string;
  imposterIds?: string[];
  secretWord?: string;
  winner?: 'innocents' | 'imposter';
  imposterGuess?: string;
  isAllImposterChaos?: boolean;
}

export type UnoColor = 'red' | 'blue' | 'green' | 'yellow';
export type UnoCardColor = UnoColor | 'wild';
export type UnoValue =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoValue;
}

export interface UnoPlayerInfo {
  id: string;
  name: string;
  avatarColor: string;
  cardCount: number;
  calledUno: boolean;
}

export interface UnoState {
  phase: 'playing' | 'game-end';
  players: UnoPlayerInfo[];
  currentPlayerId: string;
  direction: 1 | -1;
  topCard: UnoCard;
  activeColor: UnoColor;
  pendingDraw: number;
  myHand: UnoCard[];
  winnerId?: string;
  stackDrawEnabled: boolean;
  lastActionText: string;
}

export interface RoomSettings {
  sketchRounds: number;
  sketchDrawTime: number;
  sketchChaosEnabled: boolean;
  unoStackDraw: boolean;
  imposterCount: 1 | 2;
  imposterChaosEnabled: boolean;
}

export interface RoomStatePayload {
  code: string;
  hostId: string;
  activeGame: GameType;
  players: Player[];
  settings: RoomSettings;
  customWords: CustomWordPack;
  sketch?: SketchState;
  imposter?: ImposterState;
  uno?: UnoState;
}

export interface LeaderboardEntry {
  name: string;
  totalScore: number;
  sketchWins: number;
  imposterWins: number;
  unoWins: number;
  gamesPlayed: number;
}
