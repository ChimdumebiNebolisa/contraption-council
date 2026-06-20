import { describe, expect, it } from 'vitest';
import {
  applyVoteChange,
  createEmptyTallies,
  createResolutionSnapshot,
  getLeader,
} from './tally';

describe('tally helpers', () => {
  it('selects the highest tally as the winner', () => {
    const tallies = createEmptyTallies();
    tallies['balloon-basket'] = 1;
    tallies['spring-sled'] = 2;

    expect(getLeader(tallies)).toBe('spring-sled');
  });

  it('uses seeded contraption order to break ties', () => {
    const tallies = createEmptyTallies();
    tallies['bridgeback-cart'] = 2;
    tallies['spring-sled'] = 2;

    expect(getLeader(tallies)).toBe('bridgeback-cart');
  });

  it('changes a vote by decrementing the old contraption and incrementing the new one', () => {
    const tallies = createEmptyTallies();
    tallies['bridgeback-cart'] = 1;

    const changed = applyVoteChange(
      tallies,
      'bridgeback-cart',
      'balloon-basket'
    );

    expect(changed['bridgeback-cart']).toBe(0);
    expect(changed['balloon-basket']).toBe(1);
  });

  it('supports switching from Bridgeback Cart to Balloon Basket to Spring Sled before resolving', () => {
    const bridgeback = applyVoteChange(createEmptyTallies(), null, 'bridgeback-cart');
    const balloon = applyVoteChange(
      bridgeback,
      'bridgeback-cart',
      'balloon-basket'
    );
    const spring = applyVoteChange(balloon, 'balloon-basket', 'spring-sled');
    const snapshot = createResolutionSnapshot(
      spring,
      'manual-flow-post',
      '2026-06-19T00:00:00.000Z'
    );

    expect(spring).toEqual({
      'bridgeback-cart': 0,
      'balloon-basket': 0,
      'spring-sled': 1,
    });
    expect(snapshot.winningContraptionId).toBe('spring-sled');
    expect(['clean', 'messy', 'failed']).toContain(snapshot.outcome);
    expect(snapshot.zones).toHaveLength(3);
  });

  it('never decrements an old tally below zero', () => {
    const changed = applyVoteChange(
      createEmptyTallies(),
      'bridgeback-cart',
      'spring-sled'
    );

    expect(changed['bridgeback-cart']).toBe(0);
    expect(changed['spring-sled']).toBe(1);
  });

  it('stores a resolved winner snapshot that does not change with later tallies', () => {
    const tallies = createEmptyTallies();
    tallies['balloon-basket'] = 3;

    const snapshot = createResolutionSnapshot(
      tallies,
      'snapshot-post',
      '2026-06-19T00:00:00.000Z'
    );
    const changed = applyVoteChange(tallies, 'balloon-basket', 'spring-sled');
    changed['spring-sled'] = 4;

    expect(snapshot.winningContraptionId).toBe('balloon-basket');
    expect(snapshot.winningContraption.name).toBe('Balloon Basket');
    expect(getLeader(changed)).toBe('spring-sled');
  });

  it('stores a crossing result snapshot that does not reroll for the same seed', () => {
    const tallies = createEmptyTallies();
    tallies['bridgeback-cart'] = 1;

    expect(
      createResolutionSnapshot(tallies, 'stable-post', '2026-06-19T00:00:00.000Z')
    ).toEqual(
      createResolutionSnapshot(tallies, 'stable-post', '2026-06-19T00:00:00.000Z')
    );
  });
});
