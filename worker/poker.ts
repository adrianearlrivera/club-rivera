import type { Card, Rank, Suit } from '../src/shared/types';

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const RANK_VALUE: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export function createShuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export interface EvaluatedHand {
  category: number; // 0 High Card .. 9 Royal Flush
  name: string;
  score: number[]; // Lexicographical comparison array
  bestFive: Card[];
}

function compareScores(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
  return compareScores(a.score, b.score);
}

function evaluateFive(cards: Card[]): EvaluatedHand {
  const sorted = [...cards].sort((a, b) => RANK_VALUE[b.rank] - RANK_VALUE[a.rank]);
  const vals = sorted.map(c => RANK_VALUE[c.rank]);
  const isFlush = sorted.every(c => c.suit === sorted[0].suit);

  // Check straight (including A-5-4-3-2 wheel)
  const uniqueVals = [...new Set(vals)];
  let isStraight = false;
  let straightHigh = vals[0];
  if (uniqueVals.length === 5) {
    if (vals[0] - vals[4] === 4) {
      isStraight = true;
      straightHigh = vals[0];
    } else if (vals[0] === 14 && vals[1] === 5 && vals[2] === 4 && vals[3] === 3 && vals[4] === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  // Group counts
  const counts = new Map<number, number>();
  for (const v of vals) counts.set(v, (counts.get(v) ?? 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return { category: 9, name: 'Royal Flush', score: [9, 14], bestFive: sorted };
    }
    return { category: 8, name: 'Straight Flush', score: [8, straightHigh], bestFive: sorted };
  }
  if (groups[0][1] === 4) {
    return {
      category: 7,
      name: 'Four of a Kind',
      score: [7, groups[0][0], groups[1][0]],
      bestFive: sorted
    };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      category: 6,
      name: 'Full House',
      score: [6, groups[0][0], groups[1][0]],
      bestFive: sorted
    };
  }
  if (isFlush) {
    return { category: 5, name: 'Flush', score: [5, ...vals], bestFive: sorted };
  }
  if (isStraight) {
    return { category: 4, name: 'Straight', score: [4, straightHigh], bestFive: sorted };
  }
  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map(g => g[0]);
    return { category: 3, name: 'Three of a Kind', score: [3, groups[0][0], ...kickers], bestFive: sorted };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      category: 2,
      name: 'Two Pair',
      score: [2, groups[0][0], groups[1][0], groups[2][0]],
      bestFive: sorted
    };
  }
  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map(g => g[0]);
    return { category: 1, name: 'One Pair', score: [1, groups[0][0], ...kickers], bestFive: sorted };
  }
  return { category: 0, name: 'High Card', score: [0, ...vals], bestFive: sorted };
}

export function evaluateBestHand(cards: Card[]): EvaluatedHand {
  if (cards.length < 5) {
    // Pre-flop helper hint
    if (cards.length === 2) {
      const [a, b] = cards;
      if (a.rank === b.rank) {
        return { category: 1, name: `Pocket ${a.rank}s`, score: [1, RANK_VALUE[a.rank]], bestFive: cards };
      }
      const suited = a.suit === b.suit ? ' Suited' : '';
      const sorted = [...cards].sort((x, y) => RANK_VALUE[y.rank] - RANK_VALUE[x.rank]);
      return {
        category: 0,
        name: `${sorted[0].rank}-${sorted[1].rank}${suited}`,
        score: [0, RANK_VALUE[sorted[0].rank], RANK_VALUE[sorted[1].rank]],
        bestFive: sorted
      };
    }
    return { category: 0, name: 'Waiting...', score: [0], bestFive: cards };
  }

  let best: EvaluatedHand | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            const hand = evaluateFive([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || compareHands(hand, best) > 0) {
              best = hand;
            }
          }
        }
      }
    }
  }
  return best!;
}
