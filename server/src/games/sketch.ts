import { ChaosModifier, Player, RoomSettings, SketchState, SketchStroke } from '../types.js';
import { BUILTIN_SKETCH_WORDS, pickRandom } from '../words.js';

export interface SketchInternal {
  phase: SketchState['phase'];
  round: number;
  maxRounds: number;
  drawerOrder: string[];
  drawerIndex: number;
  drawerId: string;
  drawerName: string;
  wordChoices: string[];
  secretWord: string;
  revealedIndices: Set<number>;
  guessedPlayerIds: Set<string>;
  chaosModifier: ChaosModifier;
  timeLeft: number;
  roundScores: Record<string, number>;
  strokes: SketchStroke[];
  timer: NodeJS.Timeout | null;
}

export interface GameCallbacks {
  getPlayers: () => Player[];
  getSettings: () => RoomSettings;
  getCustomSketchWords: () => string[];
  broadcastState: () => void;
  sendSystemMessage: (text: string) => void;
  sendDirectMessage: (playerId: string, text: string, type: 'close-guess' | 'correct-guess') => void;
  awardPoints: (playerId: string, points: number) => void;
  finishGame: (game: 'sketch', scores: { name: string; points: number; isWinner: boolean }[]) => void;
}

function maskWord(word: string, revealed: Set<number>): string {
  return word
    .split('')
    .map((ch, idx) => {
      if (ch === ' ') return '  ';
      if (ch === '-' || ch === "'") return ch;
      return revealed.has(idx) ? ch : '_';
    })
    .join(' ');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function pickChaosModifier(enabled: boolean): ChaosModifier {
  if (!enabled) return 'none';
  const roll = Math.random();
  if (roll < 0.5) return 'none';
  if (roll < 0.67) return 'invisible-ink';
  if (roll < 0.84) return 'tiny-canvas';
  return 'one-stroke';
}

export function clearSketchTimer(state?: SketchInternal): void {
  if (state?.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
}

export function createSketchGame(cb: GameCallbacks): SketchInternal {
  const players = cb.getPlayers().filter((p) => p.connected);
  const settings = cb.getSettings();
  const drawerOrder = players.map((p) => p.id);

  const state: SketchInternal = {
    phase: 'choosing',
    round: 1,
    maxRounds: settings.sketchRounds,
    drawerOrder,
    drawerIndex: 0,
    drawerId: drawerOrder[0] ?? '',
    drawerName: players[0]?.name ?? 'Player',
    wordChoices: [],
    secretWord: '',
    revealedIndices: new Set(),
    guessedPlayerIds: new Set(),
    chaosModifier: 'none',
    timeLeft: 12,
    roundScores: {},
    strokes: [],
    timer: null,
  };

  startTurn(state, cb);
  return state;
}

function startTurn(state: SketchInternal, cb: GameCallbacks): void {
  clearSketchTimer(state);
  const players = cb.getPlayers().filter((p) => p.connected);
  if (players.length < 2) {
    state.phase = 'game-end';
    cb.broadcastState();
    return;
  }

  // Ensure drawer is valid and connected
  let drawer = players.find((p) => p.id === state.drawerOrder[state.drawerIndex]);
  if (!drawer) {
    state.drawerOrder = players.map((p) => p.id);
    state.drawerIndex = state.drawerIndex % state.drawerOrder.length;
    drawer = players[state.drawerIndex];
  }

  state.drawerId = drawer.id;
  state.drawerName = drawer.name;
  state.phase = 'choosing';
  state.strokes = [];
  state.guessedPlayerIds.clear();
  state.revealedIndices.clear();
  state.roundScores = {};
  state.secretWord = '';
  state.timeLeft = 12;

  const pool = [...BUILTIN_SKETCH_WORDS, ...cb.getCustomSketchWords()];
  state.wordChoices = pickRandom(pool, 3);
  cb.sendSystemMessage(`🎨 ${drawer.name} is choosing a word...`);
  cb.broadcastState();

  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      selectSketchWord(state, state.drawerId, state.wordChoices[0], cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);
}

export function selectSketchWord(state: SketchInternal, playerId: string, word: string, cb: GameCallbacks): void {
  if (state.phase !== 'choosing' || playerId !== state.drawerId) return;
  if (!state.wordChoices.includes(word)) return;

  clearSketchTimer(state);
  const settings = cb.getSettings();
  state.secretWord = word;
  state.phase = 'drawing';
  state.timeLeft = settings.sketchDrawTime;
  state.chaosModifier = pickChaosModifier(settings.sketchChaosEnabled);

  if (state.chaosModifier !== 'none') {
    const labelMap: Record<ChaosModifier, string> = {
      none: '',
      'invisible-ink': '👻 Chaos Mode: Invisible Ink (strokes fade after 3s!)',
      'tiny-canvas': '🔍 Chaos Mode: Tiny Brush Only!',
      'one-stroke': '✍️ Chaos Mode: One-Stroke Challenge (no lifting pen)!',
    };
    cb.sendSystemMessage(labelMap[state.chaosModifier]);
  }
  cb.broadcastState();

  const totalTime = settings.sketchDrawTime;
  state.timer = setInterval(() => {
    state.timeLeft -= 1;

    // Reveal hints at 50% and 25%
    if (state.timeLeft === Math.floor(totalTime * 0.5) || state.timeLeft === Math.floor(totalTime * 0.25)) {
      revealRandomLetter(state);
    }

    if (state.timeLeft <= 0) {
      endTurn(state, cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);
}

function revealRandomLetter(state: SketchInternal): void {
  const candidates: number[] = [];
  for (let i = 0; i < state.secretWord.length; i++) {
    const ch = state.secretWord[i];
    if (ch !== ' ' && ch !== '-' && ch !== "'" && !state.revealedIndices.has(i)) {
      candidates.push(i);
    }
  }
  if (candidates.length > 1) {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    state.revealedIndices.add(pick);
  }
}

export function handleSketchGuess(state: SketchInternal, player: Player, text: string, cb: GameCallbacks): boolean {
  if (state.phase !== 'drawing') return false;
  if (player.id === state.drawerId || state.guessedPlayerIds.has(player.id)) {
    // Drawer or already-guessed player cannot leak word in chat if they type it
    return text.trim().toLowerCase() === state.secretWord.toLowerCase();
  }

  const guess = text.trim().toLowerCase();
  const target = state.secretWord.trim().toLowerCase();

  if (guess === target) {
    state.guessedPlayerIds.add(player.id);
    const settings = cb.getSettings();
    const timeRatio = Math.max(0.2, state.timeLeft / Math.max(1, settings.sketchDrawTime));
    const guessPoints = Math.round(50 + 100 * timeRatio);
    const drawerPoints = 25;

    state.roundScores[player.id] = (state.roundScores[player.id] ?? 0) + guessPoints;
    state.roundScores[state.drawerId] = (state.roundScores[state.drawerId] ?? 0) + drawerPoints;

    cb.awardPoints(player.id, guessPoints);
    cb.awardPoints(state.drawerId, drawerPoints);
    cb.sendSystemMessage(`✅ ${player.name} guessed the word! (+${guessPoints} pts)`);

    const activeGuessers = cb.getPlayers().filter((p) => p.connected && p.id !== state.drawerId);
    if (activeGuessers.every((p) => state.guessedPlayerIds.has(p.id))) {
      endTurn(state, cb);
    } else {
      cb.broadcastState();
    }
    return true;
  }

  if (target.length >= 4 && levenshtein(guess, target) <= 2) {
    cb.sendDirectMessage(player.id, `🔥 "${text.trim()}" is super close!`, 'close-guess');
  }
  return false;
}

function endTurn(state: SketchInternal, cb: GameCallbacks): void {
  clearSketchTimer(state);
  state.phase = 'round-end';
  state.timeLeft = 5;
  cb.sendSystemMessage(`🖌️ The word was "${state.secretWord}"!`);
  cb.broadcastState();

  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      advanceTurn(state, cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);
}

function advanceTurn(state: SketchInternal, cb: GameCallbacks): void {
  clearSketchTimer(state);
  state.drawerIndex += 1;
  if (state.drawerIndex >= state.drawerOrder.length) {
    state.drawerIndex = 0;
    state.round += 1;
  }

  if (state.round > state.maxRounds) {
    state.phase = 'game-end';
    const players = cb.getPlayers();
    const maxScore = Math.max(...players.map((p) => p.sessionScore), 0);
    cb.finishGame(
      'sketch',
      players.map((p) => ({
        name: p.name,
        points: p.sessionScore,
        isWinner: maxScore > 0 && p.sessionScore === maxScore,
      }))
    );
    cb.broadcastState();
    return;
  }

  startTurn(state, cb);
}

export function serializeSketchForPlayer(state: SketchInternal, playerId: string): SketchState {
  const isDrawer = playerId === state.drawerId;
  const hasGuessed = state.guessedPlayerIds.has(playerId);
  const revealAll = state.phase === 'round-end' || state.phase === 'game-end' || isDrawer || hasGuessed;

  return {
    phase: state.phase,
    round: state.round,
    maxRounds: state.maxRounds,
    drawerId: state.drawerId,
    drawerName: state.drawerName,
    wordLength: state.secretWord.length,
    maskedWord: revealAll ? state.secretWord : maskWord(state.secretWord, state.revealedIndices),
    wordChoices: isDrawer && state.phase === 'choosing' ? state.wordChoices : undefined,
    secretWord: revealAll ? state.secretWord : undefined,
    guessedPlayerIds: Array.from(state.guessedPlayerIds),
    chaosModifier: state.chaosModifier,
    timeLeft: state.timeLeft,
    roundScores: state.roundScores,
    strokes: state.strokes,
  };
}
