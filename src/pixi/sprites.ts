import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { Card, DealerMood } from '../shared/types';

export interface ChipPalette {
  top: number;
  side: number;
  groove: number;
  stripe: number;
  label: string;
}

// Vibrant classic 3/4 pixel poker chip palette matching the reference arc
export const CHIP_COLORS: Record<number, ChipPalette> = {
  1:   { top: 0xd92626, side: 0x8a1414, groove: 0x520a0a, stripe: 0xc99696, label: '1' },
  5:   { top: 0xf58a07, side: 0xa15508, groove: 0x613104, stripe: 0xd4b08a, label: '5' },
  10:  { top: 0xf2d61d, side: 0x998614, groove: 0x5c500a, stripe: 0xd6cc8d, label: '10' },
  20:  { top: 0x2563eb, side: 0x163175, groove: 0x0b1a42, stripe: 0x93b4f5, label: '20' },
  100: { top: 0x22c55e, side: 0x166e3a, groove: 0x0b3d20, stripe: 0x91d9ab, label: '100' },
  200: { top: 0x7c3aed, side: 0x421d85, groove: 0x240e4d, stripe: 0xb99af5, label: '200' },
  500: { top: 0xe828d8, side: 0x8c1882, groove: 0x520b4c, stripe: 0xe89ce2, label: '500' }
};

function px(g: Graphics, x: number, y: number, w: number, h: number, color: number, scale: number) {
  g.rect(x * scale, y * scale, w * scale, h * scale).fill(color);
}

/**
 * DEALER-64: Retro beige CRT computer-head dealer sprite with green visor & big crimson bowtie
 */
export function createDealerBotSprite(mood: DealerMood, scale = 4): Container {
  const container = new Container();
  const g = new Graphics();

  px(g, 12, 0, 2, 1, 0xffd43b, scale);
  px(g, 12, 1, 2, 2, 0xb8a88a, scale);

  px(g, 5, 2, 16, 1, 0x51cf66, scale);
  px(g, 4, 3, 18, 2, 0x2b8a3e, scale);
  px(g, 3, 4, 20, 1, 0x09090b, scale);

  px(g, 3, 5, 1, 11, 0x09090b, scale);
  px(g, 22, 5, 1, 11, 0x09090b, scale);
  px(g, 4, 5, 18, 11, 0xe6dcc3, scale);
  px(g, 20, 5, 2, 11, 0xc2b495, scale);
  px(g, 4, 16, 18, 1, 0x09090b, scale);

  px(g, 6, 6, 14, 9, 0x0b1f13, scale);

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
    px(g, 8, 7, 1, 4, 0xffd43b, scale);
    px(g, 7, 8, 3, 1, 0xffd43b, scale);
    px(g, 7, 10, 3, 1, 0xffd43b, scale);
    px(g, 17, 7, 1, 4, 0xffd43b, scale);
    px(g, 16, 8, 3, 1, 0xffd43b, scale);
    px(g, 16, 10, 3, 1, 0xffd43b, scale);
    px(g, 9, 12, 8, 2, 0x51cf66, scale);
    px(g, 10, 12, 6, 1, 0x09090b, scale);
  }

  px(g, 20, 14, 1, 1, 0xff4d4d, scale);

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

  g.rect(4, 4, w, h).fill({ color: 0x09090b, alpha: 0.7 });

  if (!card) {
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
 * Draw a single 3/4 cylindrical pixel-art poker chip stack (matching the classic retro arc style)
 */
function createCylinderChipTower(denom: number, count: number, scale: number): Container {
  const c = CHIP_COLORS[denom] ?? CHIP_COLORS[100];
  const tower = new Container();
  const g = new Graphics();
  const discs = Math.max(1, Math.min(count, 6));
  const stepH = 3; // 3 logical pixels per stacked chip side
  const topY = -(discs - 1) * stepH;

  // Draw stacked cylindrical sides from bottom up so upper discs overlap cleanly
  for (let i = 0; i < discs; i++) {
    const sy = 12 - i * stepH; // bottom rim of chip i
    // Rounded bottom cylinder silhouette (16px wide)
    px(g, 0, sy, 16, 3, c.side, scale);
    px(g, 1, sy + 2, 14, 2, c.side, scale);
    px(g, 3, sy + 3, 10, 1, c.side, scale);
    px(g, 5, sy + 4, 6, 1, c.groove, scale);
    // Vertical casino edge stripes down the side
    px(g, 2, sy, 2, 3, c.stripe, scale);
    px(g, 7, sy + 1, 2, 3, c.stripe, scale);
    px(g, 12, sy, 2, 3, c.stripe, scale);
    // Crisp dark groove line separating chips
    px(g, 1, sy + 2, 14, 1, c.groove, scale);
  }

  // Draw top circular 16x14 pixel chip face (white + colored dashed rim + white center)
  const ty = topY;
  // Outer circular silhouette (base chip color)
  px(g, 4, ty + 0, 8, 14, c.top, scale);
  px(g, 2, ty + 1, 12, 12, c.top, scale);
  px(g, 1, ty + 2, 14, 10, c.top, scale);
  px(g, 0, ty + 4, 16, 6, c.top, scale);

  // White alternating rim dashes around the circle (N, S, E, W, NE, NW, SE, SW)
  px(g, 7, ty + 0, 2, 2, 0xffffff, scale);  // Top
  px(g, 7, ty + 12, 2, 2, 0xffffff, scale); // Bottom
  px(g, 0, ty + 6, 2, 2, 0xffffff, scale);  // Left
  px(g, 14, ty + 6, 2, 2, 0xffffff, scale); // Right
  px(g, 2, ty + 2, 2, 2, 0xffffff, scale);  // NW
  px(g, 12, ty + 2, 2, 2, 0xffffff, scale); // NE
  px(g, 2, ty + 10, 2, 2, 0xffffff, scale); // SW
  px(g, 12, ty + 10, 2, 2, 0xffffff, scale);// SE

  // Crisp White Inner Circle
  px(g, 4, ty + 3, 8, 8, 0xffffff, scale);
  px(g, 3, ty + 4, 10, 6, 0xffffff, scale);

  tower.addChild(g);

  // Denomination number in crisp black right inside the white circle
  const label = new Text({
    text: c.label,
    style: new TextStyle({
      fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
      fontSize: Math.max(8, Math.round((c.label.length >= 3 ? 4.3 : 5.4) * scale)),
      fontWeight: 'bold',
      fill: 0x09090b
    })
  });
  label.anchor.set(0.5);
  label.position.set(8 * scale, (ty + 7) * scale);
  tower.addChild(label);

  return tower;
}

/**
 * 3/4 Top-Down Pixel Poker Chip Pile (breaks amount into vibrant cylindrical chip towers)
 */
export function createChipPileSprite(amount: number, compact = false): Container {
  const container = new Container();
  let rem = Math.max(0, amount);
  const towers: { denom: number; count: number }[] = [];

  for (const denom of [500, 200, 100, 20, 10, 5, 1]) {
    const n = Math.floor(rem / denom);
    if (n > 0) {
      towers.push({ denom, count: Math.min(n, compact ? 4 : 6) });
      rem -= n * denom;
      if (towers.length >= (compact ? 3 : 5)) break;
    }
  }
  if (towers.length === 0 && amount > 0) towers.push({ denom: 10, count: 1 });

  const scale = compact ? 1.5 : 2.1;
  const towerW = 16 * scale;
  const gap = Math.round(2 * scale);

  towers.forEach((t, idx) => {
    const tower = createCylinderChipTower(t.denom, t.count, scale);
    tower.position.set(idx * (towerW + gap), 0);
    container.addChild(tower);
  });

  return container;
}

/**
 * 8x8 Pixel Player Avatar Sprite
 */
export function createAvatarSprite(idx: number, scale = 4): Graphics {
  const g = new Graphics();
  const a = idx % 4;
  if (a === 0) {
    px(g, 0, 0, 8, 8, 0x8f2438, scale);
    px(g, 2, 1, 4, 1, 0xffd43b, scale);
    px(g, 1, 2, 6, 4, 0xf5cfa0, scale);
    px(g, 1, 3, 6, 1, 0x09090b, scale);
    px(g, 2, 3, 1, 1, 0xffd43b, scale);
    px(g, 5, 3, 1, 1, 0xffd43b, scale);
    px(g, 1, 6, 6, 2, 0x09090b, scale);
  } else if (a === 1) {
    px(g, 0, 0, 8, 8, 0x115935, scale);
    px(g, 1, 1, 1, 2, 0xf7a048, scale);
    px(g, 6, 1, 1, 2, 0xf7a048, scale);
    px(g, 3, 1, 2, 1, 0xffd43b, scale);
    px(g, 1, 2, 6, 5, 0xf7a048, scale);
    px(g, 2, 4, 1, 1, 0x09090b, scale);
    px(g, 5, 4, 1, 1, 0x09090b, scale);
    px(g, 3, 5, 2, 1, 0xfaf3df, scale);
  } else if (a === 2) {
    px(g, 0, 0, 8, 8, 0x5c2414, scale);
    px(g, 2, 0, 4, 1, 0x8f4228, scale);
    px(g, 1, 1, 6, 1, 0xd4a017, scale);
    px(g, 1, 2, 6, 4, 0xe8be8c, scale);
    px(g, 2, 3, 1, 1, 0x09090b, scale);
    px(g, 5, 3, 1, 1, 0x09090b, scale);
    px(g, 2, 5, 4, 1, 0x5c2414, scale);
    px(g, 1, 6, 6, 2, 0x9e1b24, scale);
  } else {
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
