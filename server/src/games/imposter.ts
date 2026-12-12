import { ImposterClue, ImposterState, ImposterWordPair, Player, RoomSettings } from '../types.js';
import { BUILTIN_IMPOSTER_PAIRS, pickRandom } from '../words.js';

export interface ImposterInternal {
  phase: ImposterState['phase'];
  round: number;
  turnOrder: string[];
  currentTurnIndex: number;
  clues: ImposterClue[];
  votes: Record<string, string>;
  imposterIds: Set<string>;
  pair: ImposterWordPair;
  timeLeft: number;
  ejectedPlayerId?: string;
  winner?: 'innocents' | 'imposter';
  imposterGuess?: string;
  isAllImposterChaos: boolean;
  timer: NodeJS.Timeout | null;
}

export interface ImposterCallbacks {
  getPlayers: () => Player[];
  getSettings: () => RoomSettings;
  getCustomImposterPairs: () => ImposterWordPair[];
  broadcastState: () => void;
  sendSystemMessage: (text: string) => void;
  awardPoints: (playerId: string, points: number) => void;
  finishGame: (game: 'imposter', scores: { name: string; points: number; isWinner: boolean }[]) => void;
}

export function clearImposterTimer(state?: ImposterInternal): void {
  if (state?.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
}

export function createImposterGame(cb: ImposterCallbacks, round = 1): ImposterInternal {
  const players = cb.getPlayers().filter((p) => p.connected);
  const settings = cb.getSettings();
  const shuffled = pickRandom(players, players.length);
  const turnOrder = shuffled.map((p) => p.id);

  const isAllImposterChaos = settings.imposterChaosEnabled && Math.random() < 0.2;
  const impCount = settings.imposterCount === 2 && players.length >= 6 ? 2 : 1;
  const imposters = isAllImposterChaos ? players : pickRandom(players, impCount);
  const imposterIds = new Set(imposters.map((p) => p.id));

  const pool = [...BUILTIN_IMPOSTER_PAIRS, ...cb.getCustomImposterPairs()];
  const pair = pickRandom(pool, 1)[0] ?? BUILTIN_IMPOSTER_PAIRS[0];

  const state: ImposterInternal = {
    phase: 'role-reveal',
    round,
    turnOrder,
    currentTurnIndex: 0,
    clues: [],
    votes: {},
    imposterIds,
    pair,
    timeLeft: 6,
    isAllImposterChaos,
    timer: null,
  };

  cb.sendSystemMessage(`🕵️ Round ${round}: Roles & secret words have been dealt!`);
  cb.broadcastState();

  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      startCluePhase(state, cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);

  return state;
}

function startCluePhase(state: ImposterInternal, cb: ImposterCallbacks): void {
  clearImposterTimer(state);
  state.phase = 'clues';
  state.currentTurnIndex = 0;
  state.timeLeft = 25;
  const firstPlayer = cb.getPlayers().find((p) => p.id === state.turnOrder[0]);
  cb.sendSystemMessage(`💬 Clue Phase! ${firstPlayer?.name ?? 'Player'} goes first.`);
  cb.broadcastState();

  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      const currentId = state.turnOrder[state.currentTurnIndex];
      const currentPlayer = cb.getPlayers().find((p) => p.id === currentId);
      submitImposterClue(state, currentId, currentPlayer?.name ?? 'Player', '(skipped)', cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);
}

export function submitImposterClue(
  state: ImposterInternal,
  playerId: string,
  playerName: string,
  clue: string,
  cb: ImposterCallbacks
): void {
  if (state.phase !== 'clues') return;
  if (state.turnOrder[state.currentTurnIndex] !== playerId) return;

  const cleaned = clue.trim().slice(0, 32) || '...';
  state.clues.push({ playerId, playerName, clue: cleaned });
  cb.sendSystemMessage(`📝 ${playerName}'s clue: "${cleaned}"`);

  state.currentTurnIndex += 1;
  if (state.currentTurnIndex >= state.turnOrder.length) {
    startDiscussionPhase(state, cb);
  } else {
    state.timeLeft = 25;
    cb.broadcastState();
  }
}

function startDiscussionPhase(state: ImposterInternal, cb: ImposterCallbacks): void {
  clearImposterTimer(state);
  state.phase = 'discussion';
  state.timeLeft = 40;
  cb.sendSystemMessage('🗣️ Discussion Phase! Debate in chat before voting.');
  cb.broadcastState();

  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      startVotingPhase(state, cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);
}

export function skipToVoting(state: ImposterInternal, cb: ImposterCallbacks): void {
  if (state.phase !== 'discussion') return;
  startVotingPhase(state, cb);
}

function startVotingPhase(state: ImposterInternal, cb: ImposterCallbacks): void {
  clearImposterTimer(state);
  state.phase = 'voting';
  state.votes = {};
  state.timeLeft = 30;
  cb.sendSystemMessage('🗳️ Voting Phase! Pick who you think is the Imposter.');
  cb.broadcastState();

  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      tallyVotes(state, cb);
    } else {
      cb.broadcastState();
    }
  }, 1000);
}

export function castImposterVote(state: ImposterInternal, voterId: string, targetId: string, cb: ImposterCallbacks): void {
  if (state.phase !== 'voting') return;
  if (state.votes[voterId]) return;
  state.votes[voterId] = targetId;

  const connectedPlayers = cb.getPlayers().filter((p) => p.connected);
  if (connectedPlayers.every((p) => Boolean(state.votes[p.id]))) {
    tallyVotes(state, cb);
  } else {
    cb.broadcastState();
  }
}

function tallyVotes(state: ImposterInternal, cb: ImposterCallbacks): void {
  clearImposterTimer(state);
  const counts: Record<string, number> = {};
  for (const targetId of Object.values(state.votes)) {
    counts[targetId] = (counts[targetId] ?? 0) + 1;
  }

  let topTarget = 'skip';
  let topCount = 0;
  let tie = false;

  for (const [targetId, count] of Object.entries(counts)) {
    if (count > topCount) {
      topCount = count;
      topTarget = targetId;
      tie = false;
    } else if (count === topCount) {
      tie = true;
    }
  }

  if (state.isAllImposterChaos) {
    state.ejectedPlayerId = topTarget === 'skip' ? undefined : topTarget;
    finishImposterRound(
      state,
      'imposter',
      cb,
      '🤯 CHAOS ROUND! Literally EVERYONE was an Imposter!'
    );
    return;
  }

  if (tie || topTarget === 'skip' || topCount === 0) {
    state.ejectedPlayerId = undefined;
    finishImposterRound(state, 'imposter', cb, 'No one was voted out — the Imposter escapes!');
    return;
  }

  state.ejectedPlayerId = topTarget;
  const ejected = cb.getPlayers().find((p) => p.id === topTarget);

  if (state.imposterIds.has(topTarget)) {
    // Imposter gets one last-chance guess!
    state.phase = 'imposter-guess';
    state.timeLeft = 20;
    cb.sendSystemMessage(`🚨 ${ejected?.name ?? 'Someone'} was caught! They have 20s to guess the secret word to steal the win!`);
    cb.broadcastState();

    state.timer = setInterval(() => {
      state.timeLeft -= 1;
      if (state.timeLeft <= 0) {
        finishImposterRound(state, 'innocents', cb, 'Imposter ran out of time! Innocents win!');
      } else {
        cb.broadcastState();
      }
    }, 1000);
  } else {
    finishImposterRound(state, 'imposter', cb, `${ejected?.name ?? 'An Innocent'} was ejected! The Imposter wins!`);
  }
}

export function submitImposterFinalGuess(state: ImposterInternal, playerId: string, guess: string, cb: ImposterCallbacks): void {
  if (state.phase !== 'imposter-guess') return;
  if (!state.imposterIds.has(playerId)) return;

  state.imposterGuess = guess.trim();
  const isCorrect = guess.trim().toLowerCase() === state.pair.word.trim().toLowerCase();
  if (isCorrect) {
    finishImposterRound(state, 'imposter', cb, `🤯 The Imposter guessed "${state.pair.word}" and STOLE the win!`);
  } else {
    finishImposterRound(state, 'innocents', cb, `❌ Imposter guessed "${state.imposterGuess}" — Innocents win!`);
  }
}

function finishImposterRound(
  state: ImposterInternal,
  winner: 'innocents' | 'imposter',
  cb: ImposterCallbacks,
  announcement: string
): void {
  clearImposterTimer(state);
  state.phase = 'round-end';
  state.winner = winner;
  state.timeLeft = 0;

  const players = cb.getPlayers();
  const roundResults: { name: string; points: number; isWinner: boolean }[] = [];

  for (const p of players) {
    const isImp = state.imposterIds.has(p.id);
    const won = (winner === 'imposter' && isImp) || (winner === 'innocents' && !isImp);
    const pts = won ? (isImp ? 150 : 100) : 0;
    if (pts > 0) cb.awardPoints(p.id, pts);
    roundResults.push({ name: p.name, points: pts, isWinner: won });
  }

  cb.sendSystemMessage(`🏁 ${announcement} (Secret word: "${state.pair.word}")`);
  cb.finishGame('imposter', roundResults);
  cb.broadcastState();
}

export function serializeImposterForPlayer(state: ImposterInternal, playerId: string): ImposterState {
  const isImp = state.imposterIds.has(playerId);
  const revealed = state.phase === 'round-end';
  const voteCounts: Record<string, number> = {};
  if (revealed) {
    for (const target of Object.values(state.votes)) {
      voteCounts[target] = (voteCounts[target] ?? 0) + 1;
    }
  }

  return {
    phase: state.phase,
    round: state.round,
    turnOrder: state.turnOrder,
    currentTurnIndex: state.currentTurnIndex,
    clues: state.clues,
    votedPlayerIds: Object.keys(state.votes),
    voteCounts: revealed ? voteCounts : undefined,
    myRole: isImp ? 'imposter' : 'innocent',
    myWord: isImp ? state.pair.decoy : state.pair.word,
    myHint: isImp ? state.pair.hint : undefined,
    timeLeft: state.timeLeft,
    ejectedPlayerId: state.ejectedPlayerId,
    imposterIds: revealed ? Array.from(state.imposterIds) : undefined,
    secretWord: revealed ? state.pair.word : undefined,
    winner: state.winner,
    imposterGuess: state.imposterGuess,
    isAllImposterChaos: revealed ? state.isAllImposterChaos : undefined,
  };
}
