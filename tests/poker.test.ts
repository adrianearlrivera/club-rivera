import { describe, expect, it } from 'vitest';
import type { Card, Rank, Suit } from '../src/shared/types';
import { compareHands, createShuffledDeck, evaluateBestHand } from '../worker/poker';

function c(rank: Rank, suit: Suit): Card {
  return { rank, suit };
}

describe('createShuffledDeck', () => {
  it('returns 52 unique cards across 4 suits and 13 ranks', () => {
    const deck = createShuffledDeck();
    expect(deck).toHaveLength(52);

    const uniqueKeys = new Set(deck.map(card => `${card.rank}${card.suit}`));
    expect(uniqueKeys.size).toBe(52);

    const suitCounts = new Map<Suit, number>();
    const rankCounts = new Map<Rank, number>();
    for (const card of deck) {
      suitCounts.set(card.suit, (suitCounts.get(card.suit) ?? 0) + 1);
      rankCounts.set(card.rank, (rankCounts.get(card.rank) ?? 0) + 1);
    }

    expect(suitCounts.size).toBe(4);
    for (const count of suitCounts.values()) {
      expect(count).toBe(13);
    }

    expect(rankCounts.size).toBe(13);
    for (const count of rankCounts.values()) {
      expect(count).toBe(4);
    }
  });
});

describe('evaluateBestHand - all 10 hand categories', () => {
  it('identifies a Royal Flush', () => {
    const hand = evaluateBestHand([
      c('10', '♠'), c('J', '♠'), c('Q', '♠'), c('K', '♠'), c('A', '♠'),
      c('2', '♥'), c('7', '♦')
    ]);
    expect(hand.category).toBe(9);
    expect(hand.name).toBe('Royal Flush');
    expect(hand.score).toEqual([9, 14]);
  });

  it('identifies a Straight Flush (including steel wheel)', () => {
    const hand = evaluateBestHand([
      c('5', '♥'), c('6', '♥'), c('7', '♥'), c('8', '♥'), c('9', '♥'),
      c('K', '♠'), c('2', '♣')
    ]);
    expect(hand.category).toBe(8);
    expect(hand.name).toBe('Straight Flush');
    expect(hand.score).toEqual([8, 9]);

    const steelWheel = evaluateBestHand([
      c('A', '♣'), c('2', '♣'), c('3', '♣'), c('4', '♣'), c('5', '♣')
    ]);
    expect(steelWheel.category).toBe(8);
    expect(steelWheel.name).toBe('Straight Flush');
    expect(steelWheel.score).toEqual([8, 5]);
  });

  it('identifies Four of a Kind and picks the best kicker', () => {
    const hand = evaluateBestHand([
      c('Q', '♠'), c('Q', '♥'), c('Q', '♦'), c('Q', '♣'),
      c('3', '♠'), c('A', '♥'), c('9', '♣')
    ]);
    expect(hand.category).toBe(7);
    expect(hand.name).toBe('Four of a Kind');
    expect(hand.score).toEqual([7, 12, 14]);
  });

  it('identifies a Full House', () => {
    const hand = evaluateBestHand([
      c('K', '♠'), c('K', '♥'), c('K', '♦'),
      c('8', '♣'), c('8', '♠'), c('4', '♥'), c('4', '♦')
    ]);
    expect(hand.category).toBe(6);
    expect(hand.name).toBe('Full House');
    expect(hand.score).toEqual([6, 13, 8]);
  });

  it('identifies a Flush and picks the highest 5 suited cards', () => {
    const hand = evaluateBestHand([
      c('2', '♦'), c('5', '♦'), c('7', '♦'), c('9', '♦'), c('J', '♦'), c('A', '♦'),
      c('K', '♠')
    ]);
    expect(hand.category).toBe(5);
    expect(hand.name).toBe('Flush');
    expect(hand.score).toEqual([5, 14, 11, 9, 7, 5]);
  });

  it('identifies a Straight and the A-2-3-4-5 wheel straight', () => {
    const straight = evaluateBestHand([
      c('6', '♠'), c('7', '♥'), c('8', '♦'), c('9', '♣'), c('10', '♠'),
      c('2', '♥'), c('K', '♦')
    ]);
    expect(straight.category).toBe(4);
    expect(straight.name).toBe('Straight');
    expect(straight.score).toEqual([4, 10]);

    const wheel = evaluateBestHand([
      c('A', '♠'), c('2', '♥'), c('3', '♦'), c('4', '♣'), c('5', '♠'),
      c('K', '♥'), c('9', '♦')
    ]);
    expect(wheel.category).toBe(4);
    expect(wheel.name).toBe('Straight');
    expect(wheel.score).toEqual([4, 5]);
  });

  it('identifies Three of a Kind', () => {
    const hand = evaluateBestHand([
      c('J', '♠'), c('J', '♥'), c('J', '♦'),
      c('A', '♣'), c('9', '♠'), c('4', '♥'), c('2', '♦')
    ]);
    expect(hand.category).toBe(3);
    expect(hand.name).toBe('Three of a Kind');
    expect(hand.score).toEqual([3, 11, 14, 9]);
  });

  it('identifies Two Pair and selects the top two pairs with best kicker', () => {
    const hand = evaluateBestHand([
      c('A', '♠'), c('A', '♥'),
      c('10', '♦'), c('10', '♣'),
      c('5', '♠'), c('5', '♥'), c('K', '♦')
    ]);
    expect(hand.category).toBe(2);
    expect(hand.name).toBe('Two Pair');
    expect(hand.score).toEqual([2, 14, 10, 13]);
  });

  it('identifies One Pair', () => {
    const hand = evaluateBestHand([
      c('9', '♠'), c('9', '♥'),
      c('A', '♦'), c('Q', '♣'), c('7', '♠'), c('4', '♥'), c('2', '♦')
    ]);
    expect(hand.category).toBe(1);
    expect(hand.name).toBe('One Pair');
    expect(hand.score).toEqual([1, 9, 14, 12, 7]);
  });

  it('identifies High Card', () => {
    const hand = evaluateBestHand([
      c('A', '♠'), c('Q', '♥'), c('9', '♦'), c('6', '♣'), c('4', '♠'),
      c('3', '♥'), c('2', '♦')
    ]);
    expect(hand.category).toBe(0);
    expect(hand.name).toBe('High Card');
    expect(hand.score).toEqual([0, 14, 12, 9, 6, 4]);
  });
});

describe('compareHands', () => {
  it('ranks a higher pair above a lower pair', () => {
    const kings = evaluateBestHand([
      c('K', '♠'), c('K', '♥'), c('7', '♦'), c('4', '♣'), c('2', '♠')
    ]);
    const queens = evaluateBestHand([
      c('Q', '♠'), c('Q', '♥'), c('A', '♦'), c('J', '♣'), c('10', '♠')
    ]);
    expect(compareHands(kings, queens)).toBeGreaterThan(0);
    expect(compareHands(queens, kings)).toBeLessThan(0);
  });

  it('breaks ties using kickers', () => {
    const aceKicker = evaluateBestHand([
      c('J', '♠'), c('J', '♥'), c('A', '♦'), c('8', '♣'), c('3', '♠')
    ]);
    const kingKicker = evaluateBestHand([
      c('J', '♦'), c('J', '♣'), c('K', '♠'), c('8', '♥'), c('3', '♦')
    ]);
    expect(compareHands(aceKicker, kingKicker)).toBeGreaterThan(0);
    expect(compareHands(kingKicker, aceKicker)).toBeLessThan(0);
  });

  it('ranks a 6-high straight above an A-2-3-4-5 wheel straight', () => {
    const sixHigh = evaluateBestHand([
      c('2', '♠'), c('3', '♥'), c('4', '♦'), c('5', '♣'), c('6', '♠')
    ]);
    const wheel = evaluateBestHand([
      c('A', '♠'), c('2', '♥'), c('3', '♦'), c('4', '♣'), c('5', '♠')
    ]);
    expect(compareHands(sixHigh, wheel)).toBeGreaterThan(0);
  });

  it('returns 0 for identical hands of different suits', () => {
    const handA = evaluateBestHand([
      c('A', '♠'), c('K', '♥'), c('Q', '♦'), c('9', '♣'), c('5', '♠')
    ]);
    const handB = evaluateBestHand([
      c('A', '♦'), c('K', '♣'), c('Q', '♠'), c('9', '♥'), c('5', '♦')
    ]);
    expect(compareHands(handA, handB)).toBe(0);
  });
});

describe('evaluateBestHand - 2-card pre-flop hints', () => {
  it('identifies Pocket Aces', () => {
    const hand = evaluateBestHand([c('A', '♠'), c('A', '♥')]);
    expect(hand.category).toBe(1);
    expect(hand.name).toBe('Pocket As');
    expect(hand.score).toEqual([1, 14]);
  });

  it('distinguishes suited vs offsuit hole cards and sorts high rank first', () => {
    const suited = evaluateBestHand([c('K', '♠'), c('A', '♠')]);
    expect(suited.category).toBe(0);
    expect(suited.name).toBe('A-K Suited');
    expect(suited.score).toEqual([0, 14, 13]);

    const offsuit = evaluateBestHand([c('K', '♥'), c('A', '♠')]);
    expect(offsuit.category).toBe(0);
    expect(offsuit.name).toBe('A-K');
    expect(offsuit.score).toEqual([0, 14, 13]);
  });

  it('returns Waiting... when given fewer than 5 cards (other than 2)', () => {
    const hand = evaluateBestHand([c('A', '♠'), c('K', '♠'), c('Q', '♠')]);
    expect(hand.category).toBe(0);
    expect(hand.name).toBe('Waiting...');
  });
});
