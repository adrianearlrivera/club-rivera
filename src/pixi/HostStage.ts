import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { Card, PublicPlayer, PublicTableState } from '../shared/types';
import {
  createAvatarSprite,
  createCardSprite,
  createChipPileSprite,
  createDealerBotSprite
} from './sprites';

interface FloatingEmote {
  node: Container;
  vy: number;
  life: number;
}

export class HostStage {
  private app: Application;
  private bgLayer = new Container();
  private tableLayer = new Container();
  private dealerLayer = new Container();
  private boardLayer = new Container();
  private seatsLayer = new Container();
  private emoteLayer = new Container();

  private dealerSprite: Container | null = null;
  private dealerBaseY = 0;
  private elapsed = 0;
  private emotes: FloatingEmote[] = [];
  private lastState: PublicTableState | null = null;
  private initialized = false;

  constructor() {
    this.app = new Application();
  }

  async mount(hostEl: HTMLElement) {
    await this.app.init({
      resizeTo: hostEl,
      backgroundColor: 0x111113,
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true
    });
    hostEl.appendChild(this.app.canvas);
    this.app.stage.addChild(
      this.bgLayer,
      this.tableLayer,
      this.dealerLayer,
      this.boardLayer,
      this.seatsLayer,
      this.emoteLayer
    );

    this.initialized = true;
    this.drawBackdropAndTable();

    this.app.ticker.add((ticker) => {
      this.elapsed += ticker.deltaTime * 0.05;
      // Gentle 64-bit stepped idle bob for DEALER-64
      if (this.dealerSprite) {
        const bob = Math.round(Math.sin(this.elapsed * 2.2) * 3);
        this.dealerSprite.y = this.dealerBaseY + bob;
      }

      // Animate floating showdown emotes
      for (let i = this.emotes.length - 1; i >= 0; i--) {
        const e = this.emotes[i];
        e.node.y -= e.vy * ticker.deltaTime;
        e.life -= ticker.deltaTime * 0.015;
        e.node.alpha = Math.max(0, Math.min(1, e.life));
        if (e.life <= 0) {
          this.emoteLayer.removeChild(e.node);
          e.node.destroy({ children: true });
          this.emotes.splice(i, 1);
        }
      }
    });

    window.addEventListener('resize', this.handleResize);
    if (this.lastState) this.renderState(this.lastState);
  }

  private handleResize = () => {
    if (!this.initialized) return;
    this.drawBackdropAndTable();
    if (this.lastState) this.renderState(this.lastState);
  };

  private drawBackdropAndTable() {
    this.bgLayer.removeChildren();
    this.tableLayer.removeChildren();

    const W = this.app.screen.width;
    const H = this.app.screen.height;

    // 1. Obsidian Vault & Gold Leaf Checkerboard
    const bg = new Graphics();
    const tile = 24;
    for (let y = 0; y < H; y += tile) {
      for (let x = 0; x < W; x += tile) {
        const dark = ((Math.floor(x / tile) + Math.floor(y / tile)) % 2) === 0;
        bg.rect(x, y, tile, tile).fill(dark ? 0x111113 : 0x18181d);
      }
    }
    // Art Deco Gold Frame
    bg.rect(10, 10, W - 20, H - 20).stroke({ width: 3, color: 0xd4a017 });
    this.bgLayer.addChild(bg);

    // 2. Mahogany Wood Rail + Lush Emerald Casino Felt Table
    const tableW = Math.min(W * 0.78, 920);
    const tableH = Math.min(H * 0.52, 400);
    const tx = (W - tableW) / 2;
    const ty = H * 0.34;

    const tbl = new Graphics();
    // Table shadow
    tbl.roundRect(tx + 8, ty + 10, tableW, tableH, 48).fill({ color: 0x050506, alpha: 0.75 });
    // Outer ink border
    tbl.roundRect(tx - 4, ty - 4, tableW + 8, tableH + 8, 50).fill(0x09090b);
    // Mahogany rail
    tbl.roundRect(tx, ty, tableW, tableH, 46).fill(0x5c2414);
    tbl.roundRect(tx + 4, ty + 4, tableW - 8, tableH - 8, 42).stroke({ width: 4, color: 0x8f4228 });
    // Inner brass trim
    tbl.roundRect(tx + 18, ty + 18, tableW - 36, tableH - 36, 34).fill(0x0b3b22);
    // Lush emerald felt
    tbl.roundRect(tx + 22, ty + 22, tableW - 44, tableH - 44, 30).fill(0x115935);
    // Inner gold table line
    tbl.roundRect(tx + 42, ty + 42, tableW - 84, tableH - 84, 22).stroke({
      width: 2,
      color: 0xd4a017,
      alpha: 0.45
    });

    this.tableLayer.addChild(tbl);
  }

  public spawnEmote(name: string, emoji: string) {
    if (!this.initialized) return;
    const W = this.app.screen.width;
    const H = this.app.screen.height;
    const node = new Container();

    const bubble = new Graphics();
    bubble.rect(0, 0, 120, 44).fill(0x121010).stroke({ width: 3, color: 0xffd43b });
    node.addChild(bubble);

    const txt = new Text({
      text: `${emoji} ${name}`,
      style: new TextStyle({
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 14,
        fontWeight: 'bold',
        fill: 0xfaf3df
      })
    });
    txt.anchor.set(0.5);
    txt.position.set(60, 22);
    node.addChild(txt);

    node.position.set(W * (0.2 + Math.random() * 0.6), H * 0.68);
    this.emoteLayer.addChild(node);
    this.emotes.push({ node, vy: 1.4 + Math.random() * 0.8, life: 1.4 });
  }

  public renderState(state: PublicTableState) {
    this.lastState = state;
    if (!this.initialized) return;

    const W = this.app.screen.width;
    const H = this.app.screen.height;

    // Clear dynamic layers
    this.dealerLayer.removeChildren();
    this.boardLayer.removeChildren();
    this.seatsLayer.removeChildren();

    // 1. DEALER-64 presiding at top center of the table
    const dealer = createDealerBotSprite(state.dealerMood, 3.5);
    dealer.position.set(W / 2 - 190, Math.max(24, H * 0.12));
    this.dealerSprite = dealer;
    this.dealerBaseY = dealer.y;
    this.dealerLayer.addChild(dealer);

    // Speech Bubble next to DEALER-64
    const bubbleW = Math.min(340, W * 0.42);
    const bubbleX = W / 2 - 80;
    const bubbleY = dealer.y + 12;
    const bubbleG = new Graphics();
    bubbleG.rect(bubbleX + 4, bubbleY + 4, bubbleW, 66).fill(0x09090b);
    bubbleG.rect(bubbleX, bubbleY, bubbleW, 66).fill(0xfaf3df).stroke({ width: 3, color: 0x09090b });
    this.dealerLayer.addChild(bubbleG);

    const dealerName = new Text({
      text: 'DEALER-64:',
      style: new TextStyle({
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 12,
        fontWeight: 'bold',
        fill: 0xc92a2a
      })
    });
    dealerName.position.set(bubbleX + 12, bubbleY + 8);
    this.dealerLayer.addChild(dealerName);

    const dealerSpeech = new Text({
      text: state.dealerLine,
      style: new TextStyle({
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 12,
        fontWeight: 'bold',
        fill: 0x140504,
        wordWrap: true,
        wordWrapWidth: bubbleW - 24
      })
    });
    dealerSpeech.position.set(bubbleX + 12, bubbleY + 24);
    this.dealerLayer.addChild(dealerSpeech);

    // 2. Center Board: Physical Pot Chip Pile + 5 Community Cards
    const centerY = H * 0.57;

    if (state.pot > 0) {
      const potBox = new Container();
      const chips = createChipPileSprite(state.pot, false);
      potBox.addChild(chips);
      const potLabel = new Text({
        text: `POT $${state.pot}`,
        style: new TextStyle({
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
          fontSize: 15,
          fontWeight: 'bold',
          fill: 0xffd43b,
          stroke: { color: 0x09090b, width: 4 }
        })
      });
      potLabel.position.set(chips.width + 10, -6);
      potBox.addChild(potLabel);
      potBox.position.set(W / 2 - (chips.width + 100) / 2, centerY - 68);
      this.boardLayer.addChild(potBox);
    }

    const winningSet = new Set(
      (state.showdown?.winningCards ?? []).map(c => `${c.rank}${c.suit}`)
    );

    const cardW = Math.min(68, W * 0.065);
    const cardH = Math.round(cardW * 1.4);
    const gap = 12;
    const totalCardsW = 5 * cardW + 4 * gap;
    const startX = (W - totalCardsW) / 2;

    for (let i = 0; i < 5; i++) {
      const card: Card | null = state.communityCards[i] ?? null;
      const isHighlight = card ? winningSet.has(`${card.rank}${card.suit}`) : false;
      const sprite = createCardSprite(card, { width: cardW, height: cardH, highlight: isHighlight });
      sprite.position.set(startX + i * (cardW + gap), centerY - 25);
      this.boardLayer.addChild(sprite);
    }

    // 3. Player Seats Around the Table
    const tableW = Math.min(W * 0.78, 920);
    const tableH = Math.min(H * 0.52, 400);
    const cx = W / 2;
    const cy = H * 0.34 + tableH / 2;
    const rx = tableW * 0.46;
    const ry = tableH * 0.54;

    const seatAngles = [
      Math.PI * 0.78,
      Math.PI * 0.5,
      Math.PI * 0.22,
      Math.PI * 0.0,
      Math.PI * 1.0,
      Math.PI * 1.2,
      Math.PI * 1.8,
      Math.PI * 0.65
    ];

    state.players.forEach((p, idx) => {
      const angle = seatAngles[idx % seatAngles.length];
      const sx = cx + Math.cos(angle) * rx;
      const sy = cy + Math.sin(angle) * ry;
      const plaque = this.createSeatPlaque(
        p,
        idx === state.dealerIndex,
        p.id === state.activePlayerId,
        winningSet
      );
      plaque.position.set(sx - 82, sy - 38);
      this.seatsLayer.addChild(plaque);
    });
  }

  private createSeatPlaque(
    player: PublicPlayer,
    isDealer: boolean,
    isActive: boolean,
    winningSet: Set<string>
  ): Container {
    const c = new Container();
    if (player.folded) c.alpha = 0.48;

    const w = 164;
    const h = 76;
    const borderCol = player.isWinner
      ? 0x51cf66
      : isActive
        ? 0xffd43b
        : 0xd4a017;

    const g = new Graphics();
    g.rect(4, 4, w, h).fill(0x09090b);
    g.rect(0, 0, w, h).fill(player.isWinner ? 0x0e3d24 : 0x141212).stroke({ width: 3, color: borderCol });
    c.addChild(g);

    // Avatar
    const av = createAvatarSprite(player.avatar, 4);
    av.position.set(8, 10);
    c.addChild(av);

    // Name
    const nameTxt = new Text({
      text: `${player.name}${player.isVip ? ' ★' : ''}`,
      style: new TextStyle({
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 13,
        fontWeight: 'bold',
        fill: 0xfaf3df
      })
    });
    nameTxt.position.set(48, 8);
    c.addChild(nameTxt);

    // Chip stack count
    const chipsTxt = new Text({
      text: `$${player.chips}`,
      style: new TextStyle({
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 14,
        fontWeight: 'bold',
        fill: 0xffd43b
      })
    });
    chipsTxt.position.set(48, 26);
    c.addChild(chipsTxt);

    // Action / Delta line
    const subLabel =
      player.delta !== undefined
        ? `${player.delta >= 0 ? '+' : ''}$${player.delta}`
        : player.lastAction ?? (isActive ? '● THINKING...' : '');
    if (subLabel) {
      const subTxt = new Text({
        text: subLabel,
        style: new TextStyle({
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
          fontSize: 12,
          fontWeight: 'bold',
          fill: player.delta !== undefined
            ? (player.delta >= 0 ? 0x51cf66 : 0xff6b6b)
            : (isActive ? 0x51cf66 : 0xd4c3a3)
        })
      });
      subTxt.position.set(48, 48);
      c.addChild(subTxt);
    }

    // Dealer button puck
    if (isDealer) {
      const dG = new Graphics();
      dG.circle(w - 14, 14, 11).fill(0xffd43b).stroke({ width: 2, color: 0x09090b });
      c.addChild(dG);
      const dT = new Text({
        text: 'D',
        style: new TextStyle({
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
          fontSize: 12,
          fontWeight: 'bold',
          fill: 0x09090b
        })
      });
      dT.anchor.set(0.5);
      dT.position.set(w - 14, 14);
      c.addChild(dT);
    }

    // Physical bet chips in front of plaque
    if (player.currentBet > 0) {
      const betChips = createChipPileSprite(player.currentBet, true);
      betChips.position.set(w + 6, h - 22);
      c.addChild(betChips);
    }

    // Revealed cards at showdown
    if (player.revealedCards && player.revealedCards.length === 2) {
      player.revealedCards.forEach((rc, i) => {
        const hl = winningSet.has(`${rc.rank}${rc.suit}`);
        const cardSp = createCardSprite(rc, { width: 38, height: 54, highlight: hl });
        cardSp.position.set(8 + i * 42, -46);
        c.addChild(cardSp);
      });
    }

    return c;
  }

  public destroy() {
    window.removeEventListener('resize', this.handleResize);
    if (this.initialized) {
      this.app.destroy(true, { children: true });
    }
  }
}
