import { Player, RoomSettings, UnoCard, UnoColor, UnoState, UnoValue } from '../types.js';

export interface UnoInternal {
  phase: UnoState['phase'];
  playerOrder: string[];
  hands: Record<string, UnoCard[]>;
  calledUno: Record<string, boolean>;
  deck: UnoCard[];
  discardPile: UnoCard[];
  currentIndex: number;
  direction: 1 | -1;
  activeColor: UnoColor;
  pendingDraw: number;
  winnerId?: string;
  stackDrawEnabled: boolean;
  lastActionText: string;
}

export interface UnoCallbacks {
  getPlayers: () => Player[];
  getSettings: () => RoomSettings;
  broadcastState: () => void;
  sendSystemMessage: (text: string) => void;
  awardPoints: (playerId: string, points: number) => void;
  finishGame: (game: 'uno', scores: { name: string; points: number; isWinner: boolean }[]) => void;
}

const COLORS: UnoColor[] = ['red', 'blue', 'green', 'yellow'];

function createDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 1;
  const push = (color: UnoCard['color'], value: UnoValue) => {
    deck.push({ id: `c_${seq++}_${color}_${value}`, color, value });
  };

  for (const color of COLORS) {
    push(color, '0');
    const values: UnoValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'];
    for (const v of values) {
      push(color, v);
      push(color, v);
    }
  }
  for (let i = 0; i < 4; i++) {
    push('wild', 'wild');
    push('wild', 'wild4');
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function drawFromDeck(state: UnoInternal, count: number): UnoCard[] {
  const drawn: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discardPile.length <= 1) break;
      const top = state.discardPile.pop()!;
      state.deck = [...state.discardPile];
      state.discardPile = [top];
      for (let j = state.deck.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1));
        [state.deck[j], state.deck[k]] = [state.deck[k], state.deck[j]];
      }
    }
    const card = state.deck.pop();
    if (card) drawn.push(card);
  }
  return drawn;
}

function stepIndex(state: UnoInternal, steps = 1): number {
  const len = state.playerOrder.length;
  return (((state.currentIndex + steps * state.direction) % len) + len) % len;
}

export function createUnoGame(cb: UnoCallbacks): UnoInternal {
  const players = cb.getPlayers().filter((p) => p.connected);
  const settings = cb.getSettings();
  const deck = createDeck();

  const hands: Record<string, UnoCard[]> = {};
  const calledUno: Record<string, boolean> = {};
  const playerOrder = players.map((p) => p.id);

  for (const id of playerOrder) {
    hands[id] = deck.splice(0, 7);
    calledUno[id] = false;
  }

  // Pick a non-wild starting card
  let startIndex = deck.findIndex((c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2'].includes(c.value));
  if (startIndex === -1) startIndex = 0;
  const [firstCard] = deck.splice(startIndex, 1);

  const state: UnoInternal = {
    phase: 'playing',
    playerOrder,
    hands,
    calledUno,
    deck,
    discardPile: [firstCard],
    currentIndex: 0,
    direction: 1,
    activeColor: firstCard.color === 'wild' ? 'red' : firstCard.color,
    pendingDraw: 0,
    stackDrawEnabled: settings.unoStackDraw,
    lastActionText: `Game started! ${players[0]?.name}'s turn.`,
  };

  cb.sendSystemMessage(`🃏 UNO started! ${players[0]?.name} goes first.`);
  cb.broadcastState();
  return state;
}

export function canPlayCard(state: UnoInternal, card: UnoCard): boolean {
  const top = state.discardPile[state.discardPile.length - 1];
  if (state.pendingDraw > 0) {
    if (!state.stackDrawEnabled) return false;
    if (top.value === 'draw2' && card.value === 'draw2') return true;
    if (top.value === 'wild4' && card.value === 'wild4') return true;
    return false;
  }
  if (card.color === 'wild') return true;
  return card.color === state.activeColor || card.value === top.value;
}

export function playUnoCard(
  state: UnoInternal,
  playerId: string,
  cardId: string,
  chosenColor: UnoColor | undefined,
  cb: UnoCallbacks
): void {
  if (state.phase !== 'playing') return;
  if (state.playerOrder[state.currentIndex] !== playerId) return;

  const hand = state.hands[playerId] ?? [];
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return;

  const card = hand[cardIdx];
  if (!canPlayCard(state, card)) return;

  hand.splice(cardIdx, 1);
  state.discardPile.push(card);

  const player = cb.getPlayers().find((p) => p.id === playerId);
  const playerName = player?.name ?? 'Player';

  if (hand.length !== 1) {
    state.calledUno[playerId] = false;
  }

  state.activeColor = card.color === 'wild' ? (chosenColor ?? 'red') : card.color;

  // Check win condition
  if (hand.length === 0) {
    state.phase = 'game-end';
    state.winnerId = playerId;
    state.lastActionText = `🏆 ${playerName} won UNO!`;

    const allPlayers = cb.getPlayers();
    const totalLeftoverCards = Object.values(state.hands).reduce((sum, h) => sum + h.length, 0);
    const winPoints = 100 + totalLeftoverCards * 10;
    cb.awardPoints(playerId, winPoints);
    cb.sendSystemMessage(`🏆 ${playerName} played their last card and won UNO! (+${winPoints} pts)`);
    cb.finishGame(
      'uno',
      allPlayers.map((p) => ({
        name: p.name,
        points: p.id === playerId ? winPoints : 0,
        isWinner: p.id === playerId,
      }))
    );
    cb.broadcastState();
    return;
  }

  let advanceSteps = 1;
  if (card.value === 'reverse') {
    if (state.playerOrder.length === 2) {
      advanceSteps = 2;
      state.lastActionText = `${playerName} played Reverse (acts as Skip)!`;
    } else {
      state.direction = state.direction === 1 ? -1 : 1;
      state.lastActionText = `${playerName} reversed the direction!`;
    }
  } else if (card.value === 'skip') {
    advanceSteps = 2;
    state.lastActionText = `${playerName} skipped the next player!`;
  } else if (card.value === 'draw2') {
    state.pendingDraw += 2;
    state.lastActionText = `${playerName} played +2! (Stack: +${state.pendingDraw})`;
  } else if (card.value === 'wild4') {
    state.pendingDraw += 4;
    state.lastActionText = `${playerName} played Wild +4 (${state.activeColor})! (Stack: +${state.pendingDraw})`;
  } else if (card.value === 'wild') {
    state.lastActionText = `${playerName} changed color to ${state.activeColor.toUpperCase()}!`;
  } else {
    state.lastActionText = `${playerName} played ${card.color} ${card.value}.`;
  }

  state.currentIndex = stepIndex(state, advanceSteps);
  cb.broadcastState();
}

export function drawUnoCard(state: UnoInternal, playerId: string, cb: UnoCallbacks): void {
  if (state.phase !== 'playing') return;
  if (state.playerOrder[state.currentIndex] !== playerId) return;

  const player = cb.getPlayers().find((p) => p.id === playerId);
  const playerName = player?.name ?? 'Player';
  const count = state.pendingDraw > 0 ? state.pendingDraw : 1;
  const drawn = drawFromDeck(state, count);
  state.hands[playerId].push(...drawn);
  state.calledUno[playerId] = false;

  if (state.pendingDraw > 0) {
    state.lastActionText = `${playerName} drew ${drawn.length} penalty cards!`;
    state.pendingDraw = 0;
  } else {
    state.lastActionText = `${playerName} drew a card.`;
  }

  state.currentIndex = stepIndex(state, 1);
  cb.broadcastState();
}

export function callUno(state: UnoInternal, playerId: string, cb: UnoCallbacks): void {
  if (state.phase !== 'playing') return;
  const hand = state.hands[playerId] ?? [];
  if (hand.length <= 2) {
    state.calledUno[playerId] = true;
    const player = cb.getPlayers().find((p) => p.id === playerId);
    cb.sendSystemMessage(`📣 ${player?.name ?? 'Someone'} yelled UNO!`);
    cb.broadcastState();
  }
}

export function catchUno(state: UnoInternal, catcherId: string, targetId: string, cb: UnoCallbacks): void {
  if (state.phase !== 'playing' || catcherId === targetId) return;
  const hand = state.hands[targetId] ?? [];
  if (hand.length === 1 && !state.calledUno[targetId]) {
    const drawn = drawFromDeck(state, 2);
    hand.push(...drawn);
    const catcher = cb.getPlayers().find((p) => p.id === catcherId);
    const target = cb.getPlayers().find((p) => p.id === targetId);
    cb.sendSystemMessage(`🚨 ${catcher?.name ?? 'Someone'} caught ${target?.name ?? 'a player'} not saying UNO! (+2 cards)`);
    state.lastActionText = `${target?.name ?? 'Player'} forgot to say UNO and drew 2 cards!`;
    cb.broadcastState();
  }
}

export function serializeUnoForPlayer(state: UnoInternal, playerId: string, allPlayers: Player[]): UnoState {
  const playerMap = new Map(allPlayers.map((p) => [p.id, p]));
  return {
    phase: state.phase,
    players: state.playerOrder.map((id) => {
      const p = playerMap.get(id);
      return {
        id,
        name: p?.name ?? 'Player',
        avatarColor: p?.avatarColor ?? '#64748b',
        cardCount: state.hands[id]?.length ?? 0,
        calledUno: Boolean(state.calledUno[id]),
      };
    }),
    currentPlayerId: state.playerOrder[state.currentIndex] ?? '',
    direction: state.direction,
    topCard: state.discardPile[state.discardPile.length - 1],
    activeColor: state.activeColor,
    pendingDraw: state.pendingDraw,
    myHand: state.hands[playerId] ?? [],
    winnerId: state.winnerId,
    stackDrawEnabled: state.stackDrawEnabled,
    lastActionText: state.lastActionText,
  };
}
