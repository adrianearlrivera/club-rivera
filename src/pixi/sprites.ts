import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { Card, DealerMood } from '../shared/types';

export const CHIP_COLORS: Record<number, { fill: number; rim: number; shade: number; stripe: number }> = {
  10:  { fill: 0xc92a2a, rim: 0xff8787, shade: 0x8c1818, stripe: 0xfaf3df },
  25:  { fill: 0x1971c2, rim: 0x74c0fc, shade: 0x0f4c8a, stripe: 0xfaf3df },
  100: { fill: 0x26262a, rim: 0x6b6b73, shade: 0x121216, stripe: 0xffd43b },
  500: { fill: 0xd99b00, rim: 0xffe066, shade: 0x996500, stripe: 0x140504 }
};

// Helper to draw crisp pixel blocks on a PixiJS Graphics object
function px(g: Graphics, x: number, y: number, w: number, h: number, color: number, scale: number) {
  g.rect(x * scale, y * scale, w * scale, h * scale).fill(color);
}

/**
 * DEALER-64: Retro beige CRT computer-head dealer sprite with green visor & big crimson bowtie
 */
export function createDealerBotSprite(mood: DealerMood, scale = 4): Container {
  const container = new Container();
  const g = new Graphics();

  // Antenna
  px(g, 12, 0, 2, 1, 0xffd43b, scale);
  px(g, 12, 1, 2, 2, 0xb8a88a, scale);

  // Green Casino Dealer Visor
  px(g, 5, 2, 16, 1, 0x51cf66, scale);
  px(g, 4, 3, 18, 2, 0x2b8a3e, scale);
  px(g, 3, 4, 20, 1, 0x09090b, scale);

  // Retro Beige CRT Monitor Shell
  px(g, 3, 5, 1, 11, 0x09090b, scale);
  px(g, 22, 5, 1, 11, 0x09090b, scale);
  px(g, 4, 5, 18, 11, 0xe6dcc3, scale);
  px(g, 20, 5, 2, 11, 0xc2b495, scale);
  px(g, 4, 16, 18, 1, 0x09090b, scale);

  // Dark CRT Screen Glass
  px(g, 6, 6, 14, 9, 0x0b1f13, scale);

  // Expressive Pixel Face by Mood
  if (mood === 'welcome') {
    px(g, 8, 8, 2, 1, 0x51cf66, scale);
    px(g, 7, 9, 1, 1, 0x51cf66, scale);
    px(g, 10, 9, 1, 1, 0x51cf66, scale);
    px(g, 16, 8, 2, 1, 0x51cf66, scale);
    px(g, 15, 9, 1, 1, 0x51cf66, scale);
    px(g, 18, 9, 1, 1, 0x51cf66, scale);
    px(g, 10, 12, 6, 1, 0x51cf66, scale);
    px(g, 9, 11, 1, 1, 0x51cf66, scale);
    px(g, 16, 11, 1, 1, 0x51cf66, scale);
  } else if (mood === 'dealing') {
    px(g, 7, 8, 4, 2, 0xffd43b, scale);
    px(g, 15, 8, 4, 2, 0xffd43b, scale);
    px(g, 8, 8, 1, 1, 0xffffff, scale);
    px(g, 16, 8, 1, 1, 0xffffff, scale);
    px(g, 11, 12, 5, 1, 0x51cf66, scale);
    px(g, 16, 11, 1, 1, 0x51cf66, scale);
  } else if (mood === 'tense') {
    px(g, 7, 8, 3, 3, 0xff922b, scale);
    px(g, 8, 9, 1, 1, 0x09090b, scale);
    px(g, 16, 8, 3, 3, 0xff922b, scale);
    px(g, 17, 9, 1, 1, 0x09090b, scale);
    px(g, 10, 12, 2, 1, 0xffd43b, scale);
    px(g, 12, 11, 2, 1, 0xffd43b, scale);
    px(g, 14, 12, 2, 1, 0xffd43b, scale);
  } else {
    // Win: golden star/dollar eyes + grin
    px(g, 8, 7, 1, 4, 0xffd43b, scale);
    px(g, 7, 8, 3, 1, 0xffd43b, scale);
    px(g, 7, 10, 3, 1, 0xffd43b, scale);
    px(g, 17, 7, 1, 4, 0xffd43b, scale);
    px(g, 16, 8, 3, 1, 0xffd43b, scale);
    px(g, 16, 10, 3, 1, 0xffd43b, scale);
    px(g, 9, 12, 8, 2, 0x51cf66, scale);
    px(g, 10, 12, 6, 1, 0x09090b, scale);
  }

  // Power LED
  px(g, 20, 14, 1, 1, 0xff4d4d, scale);

  // Tuxedo Shoulders & Crisp Shirt
  px(g, 4, 17, 18, 8, 0x09090b, scale);
  px(g, 5, 18, 16, 7, 0x201c1a, scale);
  px(g, 9, 17, 8, 8, 0xfaf3df, scale);

  // BIG BOLD CRIMSON CASINO BOWTIE
  px(g, 7, 17, 3, 5, 0x09090b, scale);
  px(g, 8, 18, 3, 3, 0xe03131, scale);
  px(g, 8, 18, 2, 1, 0xff6b6b, scale);
  px(g, 16, 17, 3, 5, 0x09090b, scale);
  px(g, 15, 18, 3, 3, 0xe03131, scale);
  px(g, 16, 18, 2, 1, 0xff6b6b, scale);
  px(g, 11, 18, 4, 3, 0x09090b, scale);
  px(g, 12, 18, 2, 3, 0xff8787, scale);
  px(g, 12, 19, 2, 1, 0xc92a2a, scale);

  // Gold Vest Buttons
  px(g, 12, 23, 2, 1, 0xffd43b, scale);
  px(g, 6, 21, 1, 1, 0xffd43b, scale);
  px(g, 19, 21, 1, 1, 0xffd43b, scale);

  container.addChild(g);
  return container;
}

/**
 * 64-bit Playing Card Sprite (face-up or ornate checkered back)
 */
export function createCardSprite(
  card: Card | null,
  opts: { width?: number; height?: number; highlight?: boolean } = {}
): Container {
  const w = opts.width ?? 64;
  const h = opts.height ?? 90;
  const container = new Container();
  const g = new Graphics();

  // Drop shadow
  g.rect(4, 4, w, h).fill({ color: 0x09090b, alpha: 0.7 });

  if (!card) {
    // Ornate red checkered card back
    g.rect(0, 0, w, h).fill(0x09090b);
    g.rect(3, 3, w - 6, h - 6).fill(0xf5d78e);
    g.rect(6, 6, w - 12, h - 12).fill(0x7a121a);
    const tile = 8;
    for (let y = 6; y < h - 6; y += tile) {
      for (let x = 6; x < w - 6; x += tile) {
        if (((x + y) / tile) % 2 === 0) {
          g.rect(x, y, Math.min(tile, w - 6 - x), Math.min(tile, h - 6 - y)).fill(0xb8222d);
        }
      }
    }
    container.addChild(g);
    return container;
  }

  // Face-up card
  const borderCol = opts.highlight ? 0xffd43b : 0x09090b;
  if (opts.highlight) {
    g.rect(-3, -3, w + 6, h + 6).fill({ color: 0xffd43b, alpha: 0.45 });
  }
  g.rect(0, 0, w, h).fill(borderCol);
  g.rect(3, 3, w - 6, h - 6).fill(opts.highlight ? 0xfffbe6 : 0xfaf3df);
  g.rect(3, h - 6, w - 6, 3).fill(0xdfd2b2);
  container.addChild(g);

  const isRed = card.suit === '♥' || card.suit === '♦';
  const col = isRed ? 0xc92a2a : 0x140504;

  const rankText = new Text({
    text: card.rank,
    style: new TextStyle({
      fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
      fontSize: Math.round(w * 0.3),
      fontWeight: 'bold',
      fill: col
    })
  });
  rankText.position.set(7, 5);
  container.addChild(rankText);

  const suitText = new Text({
    text: card.suit,
    style: new TextStyle({
      fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
      fontSize: Math.round(w * 0.48),
      fontWeight: 'bold',
      fill: col
    })
  });
  suitText.anchor.set(0.5);
  suitText.position.set(w / 2, h * 0.62);
  container.addChild(suitText);

  return container;
}

/**
 * 2D Stacked Pixel-Art Poker Chip Pile (breaks amount into visual towers of $500/$100/$25/$10 chips)
 */
export function createChipPileSprite(amount: number, compact = false): Container {
  const container = new Container();
  let rem = Math.max(0, amount);
  const towers: { denom: number; count: number }[] = [];
  for (const denom of [500, 100, 25, 10]) {
    const n = Math.floor(rem / denom);
    if (n > 0) {
      towers.push({ denom, count: Math.min(n, compact ? 4 : 6) });
      rem -= n * denom;
    }
  }
  if (towers.length === 0 && amount > 0) towers.push({ denom: 10, count: 1 });

  const scale = compact ? 1.5 : 2;
  let offsetX = 0;

  for (const t of towers) {
    const c = CHIP_COLORS[t.denom] ?? CHIP_COLORS[100];
    const g = new Graphics();

    // Subtle ground shadow bar/ellipse under each tower
    g.rect(1 * scale, 5 * scale, 14 * scale, 2 * scale).fill({ color: 0x09090b, alpha: 0.45 });
    g.rect(3 * scale, 6 * scale, 10 * scale, 1 * scale).fill({ color: 0x09090b, alpha: 0.3 });

    for (let i = 0; i < t.count; i++) {
      const y = -i * 5;
      // Subtle 1-pixel alternating horizontal stagger as the stack climbs
      const sx = i % 2;

      // Crisp 1px dark ink outline (chamfered pixel-brick silhouette)
      px(g, sx + 1, y, 14, 1, 0x09090b, scale);
      px(g, sx + 1, y + 5, 14, 1, 0x09090b, scale);
      px(g, sx, y + 1, 1, 4, 0x09090b, scale);
      px(g, sx + 15, y + 1, 1, 4, 0x09090b, scale);

      // Top highlight rim, rich body fill, and bottom shadow edge
      px(g, sx + 1, y + 1, 14, 1, c.rim, scale);
      px(g, sx + 1, y + 2, 14, 2, c.fill, scale);
      px(g, sx + 1, y + 4, 14, 1, c.shade, scale);

      // 3 distinct casino edge stripes (left / center / right)
      px(g, sx + 2, y + 1, 2, 3, c.stripe, scale);
      px(g, sx + 7, y + 1, 2, 3, c.stripe, scale);
      px(g, sx + 12, y + 1, 2, 3, c.stripe, scale);

      // Top-chip specular highlight glint
      if (i === t.count - 1) {
        g.rect((sx + 4) * scale, (y + 1) * scale, 2 * scale, 1 * scale).fill({ color: 0xffffff, alpha: 0.55 });
      }
    }

    g.position.set(offsetX, 0);
    container.addChild(g);
    offsetX += 18 * scale + 2;
  }

  return container;
}

/**
 * 8x8 Pixel Player Avatar Sprite
 */
export function createAvatarSprite(idx: number, scale = 4): Graphics {
  const g = new Graphics();
  const a = idx % 4;
  if (a === 0) {
    // Cool Shades
    px(g, 0, 0, 8, 8, 0x8f2438, scale);
    px(g, 2, 1, 4, 1, 0xffd43b, scale);
    px(g, 1, 2, 6, 4, 0xf5cfa0, scale);
    px(g, 1, 3, 6, 1, 0x09090b, scale);
    px(g, 2, 3, 1, 1, 0xffd43b, scale);
    px(g, 5, 3, 1, 1, 0xffd43b, scale);
    px(g, 1, 6, 6, 2, 0x09090b, scale);
  } else if (a === 1) {
    // Crown Cat
    px(g, 0, 0, 8, 8, 0x115935, scale);
    px(g, 1, 1, 1, 2, 0xf7a048, scale);
    px(g, 6, 1, 1, 2, 0xf7a048, scale);
    px(g, 3, 1, 2, 1, 0xffd43b, scale);
    px(g, 1, 2, 6, 5, 0xf7a048, scale);
    px(g, 2, 4, 1, 1, 0x09090b, scale);
    px(g, 5, 4, 1, 1, 0x09090b, scale);
    px(g, 3, 5, 2, 1, 0xfaf3df, scale);
  } else if (a === 2) {
    // High-Roller Hat
    px(g, 0, 0, 8, 8, 0x5c2414, scale);
    px(g, 2, 0, 4, 1, 0x8f4228, scale);
    px(g, 1, 1, 6, 1, 0xd4a017, scale);
    px(g, 1, 2, 6, 4, 0xe8be8c, scale);
    px(g, 2, 3, 1, 1, 0x09090b, scale);
    px(g, 5, 3, 1, 1, 0x09090b, scale);
    px(g, 2, 5, 4, 1, 0x5c2414, scale);
    px(g, 1, 6, 6, 2, 0x9e1b24, scale);
  } else {
    // Lucky Frog
    px(g, 0, 0, 8, 8, 0x1e4d36, scale);
    px(g, 1, 1, 2, 2, 0x51cf66, scale);
    px(g, 5, 1, 2, 2, 0x51cf66, scale);
    px(g, 1, 2, 1, 1, 0x09090b, scale);
    px(g, 6, 2, 1, 1, 0x09090b, scale);
    px(g, 1, 3, 6, 4, 0x2f9e44, scale);
    px(g, 2, 5, 4, 1, 0x09090b, scale);
    px(g, 2, 6, 4, 2, 0xb2f2bb, scale);
  }
  return g;
}
