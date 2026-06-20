import type {
  Challenge,
  Contraption,
  CrossingOutcome,
  CrossingZone,
  ResolverResult,
} from './types';

const hashSeed = (seed: string) => {
  let hash = 2166136261;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
};

export const rollFromSeed = (seed: string) => hashSeed(seed) % 100;

export const outcomeFromRoll = (
  zones: CrossingZone[],
  roll: number
): CrossingZone => {
  const totalWeight = zones.reduce((total, zone) => total + zone.weight, 0);
  const normalizedRoll = ((roll % totalWeight) + totalWeight) % totalWeight;
  let cursor = 0;

  for (const zone of zones) {
    cursor += zone.weight;
    if (normalizedRoll < cursor) {
      return zone;
    }
  }

  return zones[zones.length - 1];
};

const summaryFor = (contraption: Contraption, outcome: CrossingOutcome) => {
  if (outcome === 'clean') {
    return `${contraption.name} carried the snack crates across.`;
  }

  if (outcome === 'messy') {
    return `${contraption.name} made the crossing, but the landing got messy.`;
  }

  return `${contraption.name} could not finish the crossing.`;
};

const consequenceFor = (outcome: CrossingOutcome) => {
  if (outcome === 'clean') {
    return 'The crates arrive intact, and the council pretends this was always the plan.';
  }

  if (outcome === 'messy') {
    return 'The snacks survive, though the crates need a council inspection.';
  }

  return 'The council retrieves the crates and writes a very serious note about wind.';
};

const midpointRollFor = (zones: CrossingZone[], outcome: CrossingOutcome) => {
  let cursor = 0;

  for (const zone of zones) {
    if (zone.outcome === outcome) {
      return cursor + Math.floor(zone.weight / 2);
    }
    cursor += zone.weight;
  }

  return 0;
};

export const resultFromOutcome = (
  contraption: Contraption,
  outcome: CrossingOutcome,
  roll = midpointRollFor(contraption.crossingZones, outcome)
): ResolverResult => {
  const zone =
    contraption.crossingZones.find((candidate) => candidate.outcome === outcome) ??
    contraption.crossingZones[0];
  const summary = summaryFor(contraption, zone.outcome);
  const consequence = consequenceFor(zone.outcome);

  return {
    contraptionId: contraption.id,
    consequence,
    label: zone.label,
    outcome: zone.outcome,
    roll,
    summary,
    zones: contraption.crossingZones,
  };
};

export const resolveContraption = (
  challenge: Challenge,
  contraption: Contraption,
  seed: string
): ResolverResult => {
  const roll = rollFromSeed(`${seed}:${challenge.id}:${contraption.id}`);
  const zone = outcomeFromRoll(contraption.crossingZones, roll);
  return resultFromOutcome(contraption, zone.outcome, roll);
};
