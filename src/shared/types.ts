export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank =
  | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  rank: Rank;
  suit: Suit;
}

export type GamePhase = 'lobby' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type DealerMood = 'welcome' | 'dealing' | 'tense' | 'win';

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: number;
  seat: number;
  chips: number;
  currentBet: number;
  totalContribution: number;
  folded: boolean;
  allIn: boolean;
  connected: boolean;
  isVip: boolean;
  lastAction?: string;
  // Only populated at showdown or if player chooses to show bluff
  revealedCards?: Card[];
  delta?: number;
  isWinner?: boolean;
}

export interface ShowdownSummary {
  winners: { playerId: string; name: string; amount: number; handName: string }[];
  winningCards: Card[];
}

export interface PublicTableState {
  roomCode: string;
  phase: GamePhase;
  handNumber: number;
  pot: number;
  currentBet: number;
  minRaise: number;
  smallBlind: number;
  bigBlind: number;
  dealerIndex: number;
  activePlayerId: string | null;
  communityCards: Card[];
  players: PublicPlayer[];
  dealerMood: DealerMood;
  dealerLine: string;
  showdown: ShowdownSummary | null;
}

export interface PrivatePlayerState {
  playerId: string;
  holeCards: Card[];
  handHint: string;
}

// Client -> Server messages
export type ClientMessage =
  | { type: 'join_host' }
  | { type: 'join_player'; name: string; avatar: number; playerId?: string }
  | { type: 'start_game' }
  | { type: 'next_hand' }
  | { type: 'action'; action: 'fold' | 'check' | 'call' | 'raise' | 'allin'; amount?: number }
  | { type: 'show_cards' }
  | { type: 'rebuy' }
  | { type: 'emote'; emoji: string };

// Server -> Client messages
export type ServerMessage =
  | { type: 'state'; table: PublicTableState; you?: PrivatePlayerState }
  | { type: 'joined'; playerId: string }
  | { type: 'emote'; playerId: string; name: string; emoji: string }
  | { type: 'sfx'; sound: 'card' | 'chips' | 'tension' | 'win' }
  | { type: 'error'; message: string };
