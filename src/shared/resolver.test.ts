import { describe, expect, it } from 'vitest';
import { CHALLENGE, getContraption } from './challenge';
import { outcomeFromRoll, resolveContraption, rollFromSeed } from './resolver';
import type { Contraption, CrossingOutcome } from './types';

const getSeededContraption = (contraptionId: string): Contraption => {
  const contraption = getContraption(contraptionId);

  if (!contraption) {
    throw new Error(`Missing seeded contraption ${contraptionId}`);
  }

  return contraption;
};

const findSeedFor = (contraptionId: string, outcome: CrossingOutcome) => {
  const contraption = getSeededContraption(contraptionId);

  for (let index = 0; index < 1000; index += 1) {
    const seed = `seed-${index}`;
    const result = resolveContraption(CHALLENGE, contraption, seed);
    if (result.outcome === outcome) {
      return seed;
    }
  }

  throw new Error(`Could not find ${outcome} seed for ${contraptionId}`);
};

describe('resolveContraption', () => {
  it('returns the same crossing result for the same seed', () => {
    const contraption = getSeededContraption('spring-sled');

    expect(resolveContraption(CHALLENGE, contraption, 'daily-post')).toEqual(
      resolveContraption(CHALLENGE, contraption, 'daily-post')
    );
  });

  it('can produce a different roll for a different seed', () => {
    expect(rollFromSeed('daily-post-a')).not.toBe(rollFromSeed('daily-post-b'));
  });

  it('maps rolls into weighted crossing zones', () => {
    const contraption = getSeededContraption('bridgeback-cart');

    expect(outcomeFromRoll(contraption.crossingZones, 0).outcome).toBe('clean');
    expect(outcomeFromRoll(contraption.crossingZones, 69).outcome).toBe('clean');
    expect(outcomeFromRoll(contraption.crossingZones, 70).outcome).toBe('messy');
    expect(outcomeFromRoll(contraption.crossingZones, 94).outcome).toBe('messy');
    expect(outcomeFromRoll(contraption.crossingZones, 95).outcome).toBe('failed');
  });

  it('gives Bridgeback Cart a larger clean zone than Balloon Basket', () => {
    const bridgeback = getSeededContraption('bridgeback-cart');
    const balloon = getSeededContraption('balloon-basket');
    const bridgebackClean = bridgeback.crossingZones.find(
      (zone) => zone.outcome === 'clean'
    );
    const balloonClean = balloon.crossingZones.find(
      (zone) => zone.outcome === 'clean'
    );

    expect(bridgebackClean?.weight).toBeGreaterThan(balloonClean?.weight ?? 0);
  });

  it('returns clean crossing copy', () => {
    const contraption = getSeededContraption('bridgeback-cart');
    const result = resolveContraption(
      CHALLENGE,
      contraption,
      findSeedFor('bridgeback-cart', 'clean')
    );

    expect(result.label).toBe('Clean Crossing');
    expect(result.summary).toBe('Bridgeback Cart carried the snack crates across.');
    expect(result.consequence).toBe(
      'The crates arrive intact, and the council pretends this was always the plan.'
    );
  });

  it('returns messy crossing copy', () => {
    const contraption = getSeededContraption('spring-sled');
    const result = resolveContraption(
      CHALLENGE,
      contraption,
      findSeedFor('spring-sled', 'messy')
    );

    expect(result.label).toBe('Messy Crossing');
    expect(result.summary).toBe(
      'Spring Sled made the crossing, but the landing got messy.'
    );
    expect(result.consequence).toBe(
      'The snacks survive, though the crates need a council inspection.'
    );
  });

  it('returns failed crossing copy', () => {
    const contraption = getSeededContraption('balloon-basket');
    const result = resolveContraption(
      CHALLENGE,
      contraption,
      findSeedFor('balloon-basket', 'failed')
    );

    expect(result.label).toBe('Failed Crossing');
    expect(result.summary).toBe('Balloon Basket could not finish the crossing.');
    expect(result.consequence).toBe(
      'The council retrieves the crates and writes a very serious note about wind.'
    );
  });
});
