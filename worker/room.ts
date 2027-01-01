import { DurableObject } from 'cloudflare:workers';
import type {
  Card,
  ClientMessage,
  DealerMood,
  GamePhase,
  PublicPlayer,
  PublicTableState,
  ServerMessage,
  ShowdownSummary
} from '../src/shared/types';
import { compareHands, createShuffledDeck, evaluateBestHand } from './poker';

interface InternalPlayer extends PublicPlayer {
  holeCards: Card[];
  actedThisRound: boolean;
}

interface SessionMeta {
  role: 'host' | 'player';
  playerId?: string;
}

const STARTING_CHIPS = 1000;
const SMALL_BLIND = 10;
const BIG_BLIND = 20;
const MAX_PLAYERS = 8;

export class PokerRoom extends DurableObject {
  private roomCode = 'RVR4';
  private phase: GamePhase = 'lobby';
  private handNumber = 0;
  private deck: Card[] = [];
  private communityCards: Card[] = [];
  private players: InternalPlayer[] = [];
  private dealerIndex = 0;
  private activePlayerId: string | null = null;
  private pot = 0;
  private currentBet = 0;
  private minRaise = BIG_BLIND;
  private dealerMood: DealerMood = 'welcome';
  private dealerLine = 'WELCOME TO CLUB RIVERA. SCAN IN & GRAB A SEAT, HIGH ROLLERS.';
  private showdown: ShowdownSummary | null = null;
  private sessions = new Map<WebSocket, SessionMeta>();

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const codeParam = url.searchParams.get('code');
    if (codeParam) this.roomCode = codeParam.toUpperCase();

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    const role = url.searchParams.get('role') === 'host' ? 'host' : 'player';
    this.sessions.set(server, { role });

    server.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ClientMessage;
        this.handleMessage(server, msg);
      } catch {
        this.sendTo(server, { type: 'error', message: 'Invalid message format' });
      }
    });

    server.addEventListener('close', () => {
      const meta = this.sessions.get(server);
      this.sessions.delete(server);
      if (meta?.playerId) {
        const p = this.players.find(pl => pl.id === meta.playerId);
        if (p) {
          p.connected = false;
          this.broadcastState();
        }
      }
    });

    // Send initial table snapshot
    this.sendStateTo(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  private sendTo(ws: WebSocket, msg: ServerMessage) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Ignore closed sockets
    }
  }

  private broadcast(msg: ServerMessage) {
    const raw = JSON.stringify(msg);
    for (const ws of this.sessions.keys()) {
      try {
        ws.send(raw);
      } catch {
        // Ignore closed sockets
      }
    }
  }

  private buildPublicState(): PublicTableState {
    const publicPlayers: PublicPlayer[] = this.players.map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      seat: p.seat,
      chips: p.chips,
      currentBet: p.currentBet,
      totalContribution: p.totalContribution,
      folded: p.folded,
      allIn: p.allIn,
      connected: p.connected,
      isVip: p.isVip,
      lastAction: p.lastAction,
      revealedCards: p.revealedCards,
      delta: p.delta,
      isWinner: p.isWinner
    }));

    return {
      roomCode: this.roomCode,
      phase: this.phase,
      handNumber: this.handNumber,
      pot: this.pot,
      currentBet: this.currentBet,
      minRaise: this.minRaise,
      smallBlind: SMALL_BLIND,
      bigBlind: BIG_BLIND,
      dealerIndex: this.dealerIndex,
      activePlayerId: this.activePlayerId,
      communityCards: this.communityCards,
      players: publicPlayers,
      dealerMood: this.dealerMood,
      dealerLine: this.dealerLine,
      showdown: this.showdown
    };
  }

  private sendStateTo(ws: WebSocket) {
    const meta = this.sessions.get(ws);
    const table = this.buildPublicState();
    if (meta?.role === 'player' && meta.playerId) {
      const player = this.players.find(p => p.id === meta.playerId);
      if (player) {
        const hint = player.holeCards.length
          ? evaluateBestHand([...player.holeCards, ...this.communityCards]).name
          : '';
        this.sendTo(ws, {
          type: 'state',
          table,
          you: {
            playerId: player.id,
            holeCards: player.holeCards,
            handHint: hint
          }
        });
        return;
      }
    }
    this.sendTo(ws, { type: 'state', table });
  }

  private broadcastState() {
    for (const ws of this.sessions.keys()) {
      this.sendStateTo(ws);
    }
  }

  private handleMessage(ws: WebSocket, msg: ClientMessage) {
    const meta = this.sessions.get(ws);
    if (!meta) return;

    switch (msg.type) {
      case 'join_host': {
        meta.role = 'host';
        this.sendStateTo(ws);
        break;
      }

      case 'join_player': {
        const cleanName = (msg.name || 'PLAYER').trim().slice(0, 12).toUpperCase() || 'PLAYER';
        // Reconnect existing player if ID matches
        if (msg.playerId) {
          const existing = this.players.find(p => p.id === msg.playerId);
          if (existing) {
            existing.connected = true;
            existing.name = cleanName;
            existing.avatar = msg.avatar % 4;
            meta.role = 'player';
            meta.playerId = existing.id;
            this.sendTo(ws, { type: 'joined', playerId: existing.id });
            this.broadcastState();
            return;
          }
        }

        if (this.players.length >= MAX_PLAYERS) {
          this.sendTo(ws, { type: 'error', message: 'Table is full (8/8).' });
          return;
        }

        const id = crypto.randomUUID().slice(0, 8);
        const isFirst = this.players.length === 0;
        const player: InternalPlayer = {
          id,
          name: cleanName,
          avatar: (msg.avatar ?? 0) % 4,
          seat: this.players.length,
          chips: STARTING_CHIPS,
          currentBet: 0,
          totalContribution: 0,
          folded: this.phase !== 'lobby',
          allIn: false,
          connected: true,
          isVip: isFirst,
          holeCards: [],
          actedThisRound: false
        };
        this.players.push(player);
        meta.role = 'player';
        meta.playerId = id;
        this.dealerMood = 'welcome';
        this.dealerLine = `${cleanName} PULLED UP A CHAIR. ${this.players.length} AT THE TABLE.`;
        this.sendTo(ws, { type: 'joined', playerId: id });
        this.broadcast({ type: 'sfx', sound: 'chips' });
        this.broadcastState();
        break;
      }

      case 'start_game':
      case 'next_hand': {
        const eligible = this.players.filter(p => p.chips > 0);
        if (eligible.length < 2) {
          this.sendTo(ws, { type: 'error', message: 'Need at least 2 players with chips to deal.' });
          return;
        }
        this.startNewHand();
        break;
      }

      case 'rebuy': {
        if (!meta.playerId) return;
        const player = this.players.find(p => p.id === meta.playerId);
        if (player && player.chips === 0 && (this.phase === 'lobby' || this.phase === 'showdown')) {
          player.chips = STARTING_CHIPS;
          this.dealerLine = `${player.name} BOUGHT BACK IN FOR $${STARTING_CHIPS}.`;
          this.broadcast({ type: 'sfx', sound: 'chips' });
          this.broadcastState();
        }
        break;
      }

      case 'show_cards': {
        if (!meta.playerId || this.phase !== 'showdown') return;
        const player = this.players.find(p => p.id === meta.playerId);
        if (player && player.holeCards.length === 2) {
          player.revealedCards = [...player.holeCards];
          this.dealerLine = `${player.name} FLASHES THEIR HAND TO THE TABLE!`;
          this.broadcast({ type: 'sfx', sound: 'card' });
          this.broadcastState();
        }
        break;
      }

      case 'emote': {
        if (!meta.playerId) return;
        const player = this.players.find(p => p.id === meta.playerId);
        if (player) {
          this.broadcast({
            type: 'emote',
            playerId: player.id,
            name: player.name,
            emoji: msg.emoji.slice(0, 4)
          });
        }
        break;
      }

      case 'action': {
        if (!meta.playerId || meta.playerId !== this.activePlayerId) return;
        this.handlePlayerAction(meta.playerId, msg.action, msg.amount);
        break;
      }
    }
  }

  private startNewHand() {
    this.handNumber++;
    this.deck = createShuffledDeck();
    this.communityCards = [];
    this.pot = 0;
    this.showdown = null;
    this.phase = 'preflop';
    this.currentBet = BIG_BLIND;
    this.minRaise = BIG_BLIND;

    // Reset players
    for (const p of this.players) {
      p.currentBet = 0;
      p.totalContribution = 0;
      p.folded = p.chips <= 0;
      p.allIn = false;
      p.actedThisRound = false;
      p.lastAction = undefined;
      p.revealedCards = undefined;
      p.delta = undefined;
      p.isWinner = false;
      p.holeCards = p.chips > 0 ? [this.deck.pop()!, this.deck.pop()!] : [];
    }

    const activeIdxList = this.players
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => !p.folded)
      .map(({ idx }) => idx);

    if (activeIdxList.length < 2) {
      this.phase = 'lobby';
      this.broadcastState();
      return;
    }

    // Rotate dealer button among players with chips
    if (this.handNumber > 1) {
      this.dealerIndex = this.nextActiveIndex(this.dealerIndex);
    } else {
      this.dealerIndex = activeIdxList[0];
    }

    // Heads-up rule: dealer is SB, other is BB. Otherwise SB is left of dealer.
    const sbIdx = activeIdxList.length === 2
      ? this.dealerIndex
      : this.nextActiveIndex(this.dealerIndex);
    const bbIdx = this.nextActiveIndex(sbIdx);

    this.postBlind(this.players[sbIdx], SMALL_BLIND, 'SB');
    this.postBlind(this.players[bbIdx], BIG_BLIND, 'BB');

    const firstToActIdx = this.nextActionableIndex(bbIdx);
    this.activePlayerId = firstToActIdx !== null ? this.players[firstToActIdx].id : null;

    this.dealerMood = 'dealing';
    const firstPlayer = this.players.find(p => p.id === this.activePlayerId);
    this.dealerLine = `HAND #${this.handNumber} DEALT. BLINDS ARE ${SMALL_BLIND}/${BIG_BLIND}. OVER TO ${firstPlayer?.name ?? 'THE TABLE'}.`;

    this.broadcast({ type: 'sfx', sound: 'card' });
    if (!this.activePlayerId) {
      this.runOutBoardToShowdown();
    } else {
      this.broadcastState();
    }
  }

  private postBlind(player: InternalPlayer, amount: number, label: string) {
    const actual = Math.min(player.chips, amount);
    player.chips -= actual;
    player.currentBet += actual;
    player.totalContribution += actual;
    this.pot += actual;
    player.lastAction = `${label} $${actual}`;
    if (player.chips === 0) player.allIn = true;
    if (player.currentBet > this.currentBet) this.currentBet = player.currentBet;
  }

  private nextActiveIndex(fromIdx: number): number {
    const n = this.players.length;
    for (let offset = 1; offset <= n; offset++) {
      const idx = (fromIdx + offset) % n;
      if (!this.players[idx].folded) return idx;
    }
    return fromIdx;
  }

  private nextActionableIndex(fromIdx: number): number | null {
    const n = this.players.length;
    for (let offset = 1; offset <= n; offset++) {
      const idx = (fromIdx + offset) % n;
      const p = this.players[idx];
      if (!p.folded && !p.allIn) return idx;
    }
    return null;
  }

  private handlePlayerAction(
    playerId: string,
    action: 'fold' | 'check' | 'call' | 'raise' | 'allin',
    amount?: number
  ) {
    const pIdx = this.players.findIndex(p => p.id === playerId);
    if (pIdx === -1) return;
    const player = this.players[pIdx];
    const toCall = Math.max(0, this.currentBet - player.currentBet);

    if (action === 'fold') {
      player.folded = true;
      player.actedThisRound = true;
      player.lastAction = 'FOLD';
      this.dealerMood = 'dealing';
      this.dealerLine = `${player.name} FOLDS.`;
      this.broadcast({ type: 'sfx', sound: 'card' });
    } else if (action === 'check') {
      if (toCall > 0) {
        // Treat invalid check as call if they tried
        this.applyBet(player, toCall, 'CALL');
      } else {
        player.actedThisRound = true;
        player.lastAction = 'CHECK';
        this.dealerLine = `${player.name} CHECKS.`;
      }
    } else if (action === 'call') {
      this.applyBet(player, toCall, 'CALL');
      this.broadcast({ type: 'sfx', sound: 'chips' });
    } else if (action === 'allin') {
      const shove = player.chips;
      const newTotal = player.currentBet + shove;
      const raised = newTotal > this.currentBet;
      this.applyBet(player, shove, 'ALL-IN');
      if (raised) {
        this.minRaise = Math.max(this.minRaise, newTotal - this.currentBet);
        this.currentBet = newTotal;
        this.resetActedExcept(player.id);
      }
      this.dealerMood = 'tense';
      this.dealerLine = `${player.name} SHOVES ALL-IN FOR $${player.currentBet}!!`;
      this.broadcast({ type: 'sfx', sound: 'tension' });
    } else if (action === 'raise') {
      // `amount` is the additional chips tossed in OR total bet target
      const additional = Math.max(toCall, Math.min(player.chips, amount ?? (toCall + this.minRaise)));
      const newTotal = player.currentBet + additional;
      const isRaise = newTotal > this.currentBet;
      this.applyBet(player, additional, isRaise ? `RAISE $${newTotal}` : 'CALL');
      if (isRaise) {
        this.minRaise = Math.max(this.minRaise, newTotal - this.currentBet);
        this.currentBet = newTotal;
        this.resetActedExcept(player.id);
        this.dealerMood = 'tense';
        this.dealerLine = `${player.name} BUMPS IT TO $${newTotal}.`;
      } else {
        this.dealerLine = `${player.name} CALLS $${toCall}.`;
      }
      this.broadcast({ type: 'sfx', sound: 'chips' });
    }

    // Check if only 1 non-folded player remains (uncontested pot)
    const remaining = this.players.filter(p => !p.folded);
    if (remaining.length === 1) {
      this.resolveUncontested(remaining[0]);
      return;
    }

    // Check if betting round is complete
    const actionable = this.players.filter(p => !p.folded && !p.allIn);
    const allMatched = actionable.every(p => p.actedThisRound && p.currentBet === this.currentBet);

    if (actionable.length <= 1 && allMatched) {
      this.runOutBoardToShowdown();
      return;
    }

    if (allMatched) {
      this.advanceStreet();
      return;
    }

    // Advance turn to next actionable player
    const nextIdx = this.nextActionableIndex(pIdx);
    this.activePlayerId = nextIdx !== null ? this.players[nextIdx].id : null;
    this.broadcastState();
  }

  private applyBet(player: InternalPlayer, addAmount: number, label: string) {
    const actual = Math.min(player.chips, Math.max(0, addAmount));
    player.chips -= actual;
    player.currentBet += actual;
    player.totalContribution += actual;
    this.pot += actual;
    player.actedThisRound = true;
    player.lastAction = player.chips === 0 ? 'ALL-IN' : label;
    if (player.chips === 0) player.allIn = true;
  }

  private resetActedExcept(playerId: string) {
    for (const p of this.players) {
      if (p.id !== playerId && !p.folded && !p.allIn) {
        p.actedThisRound = false;
      }
    }
  }

  private advanceStreet() {
    for (const p of this.players) {
      p.currentBet = 0;
      p.actedThisRound = false;
      if (!p.folded && !p.allIn) p.lastAction = undefined;
    }
    this.currentBet = 0;
    this.minRaise = BIG_BLIND;

    if (this.phase === 'preflop') {
      this.phase = 'flop';
      this.communityCards.push(this.deck.pop()!, this.deck.pop()!, this.deck.pop()!);
      this.dealerMood = 'dealing';
      this.dealerLine = 'THE FLOP HITS THE FELT.';
    } else if (this.phase === 'flop') {
      this.phase = 'turn';
      this.communityCards.push(this.deck.pop()!);
      this.dealerMood = 'tense';
      this.dealerLine = 'FOURTH STREET — THE TURN.';
    } else if (this.phase === 'turn') {
      this.phase = 'river';
      this.communityCards.push(this.deck.pop()!);
      this.dealerMood = 'tense';
      this.dealerLine = 'FIFTH STREET — THE RIVER. FINAL BETS.';
    } else if (this.phase === 'river') {
      this.resolveShowdown();
      return;
    }

    const nextIdx = this.nextActionableIndex(this.dealerIndex);
    this.activePlayerId = nextIdx !== null ? this.players[nextIdx].id : null;
    this.broadcast({ type: 'sfx', sound: 'card' });

    if (!this.activePlayerId) {
      this.runOutBoardToShowdown();
    } else {
      this.broadcastState();
    }
  }

  private runOutBoardToShowdown() {
    while (this.communityCards.length < 5) {
      this.communityCards.push(this.deck.pop()!);
    }
    this.resolveShowdown();
  }

  private resolveUncontested(winner: InternalPlayer) {
    this.phase = 'showdown';
    this.activePlayerId = null;
    winner.chips += this.pot;
    winner.isWinner = true;
    for (const p of this.players) {
      if (p.id === winner.id) {
        p.delta = this.pot - p.totalContribution;
      } else if (p.totalContribution > 0) {
        p.delta = -p.totalContribution;
      }
    }
    this.showdown = {
      winners: [{ playerId: winner.id, name: winner.name, amount: this.pot, handName: 'Uncontested' }],
      winningCards: []
    };
    this.dealerMood = 'win';
    this.dealerLine = `EVERYONE FOLDED! ${winner.name} SCOOPS $${this.pot}.`;
    this.broadcast({ type: 'sfx', sound: 'win' });
    this.broadcastState();
  }

  private resolveShowdown() {
    this.phase = 'showdown';
    this.activePlayerId = null;

    const contenders = this.players.filter(p => !p.folded);
    const evaluated = contenders.map(p => {
      p.revealedCards = [...p.holeCards];
      return {
        player: p,
        hand: evaluateBestHand([...p.holeCards, ...this.communityCards])
      };
    });

    evaluated.sort((a, b) => compareHands(b.hand, a.hand));
    const topHand = evaluated[0].hand;
    const winners = evaluated.filter(e => compareHands(e.hand, topHand) === 0);

    const share = Math.floor(this.pot / winners.length);
    const remainder = this.pot - share * winners.length;

    const winnerSummaries: ShowdownSummary['winners'] = [];
    winners.forEach((w, idx) => {
      const won = share + (idx === 0 ? remainder : 0);
      w.player.chips += won;
      w.player.isWinner = true;
      winnerSummaries.push({
        playerId: w.player.id,
        name: w.player.name,
        amount: won,
        handName: w.hand.name
      });
    });

    for (const p of this.players) {
      const winEntry = winnerSummaries.find(w => w.playerId === p.id);
      if (winEntry) {
        p.delta = winEntry.amount - p.totalContribution;
      } else if (p.totalContribution > 0) {
        p.delta = -p.totalContribution;
      }
    }

    this.showdown = {
      winners: winnerSummaries,
      winningCards: topHand.bestFive
    };

    this.dealerMood = 'win';
    if (winners.length === 1) {
      this.dealerLine = `${winners[0].player.name} WINS $${this.pot} WITH ${topHand.name.toUpperCase()}!`;
    } else {
      const names = winners.map(w => w.player.name).join(' & ');
      this.dealerLine = `SPLIT POT! ${names} SHARE $${this.pot} (${topHand.name.toUpperCase()}).`;
    }

    this.broadcast({ type: 'sfx', sound: 'win' });
    this.broadcastState();
  }
}
