import { CHALLENGE, CONTRAPTION_ORDER, getContraption } from './challenge';
import { resolveContraption } from './resolver';
import type { ResolutionSnapshot, Tallies } from './types';

export const createEmptyTallies = (): Tallies => {
  return CONTRAPTION_ORDER.reduce<Tallies>((tallies, contraptionId) => {
    tallies[contraptionId] = 0;
    return tallies;
  }, {});
};

export const normalizeTallies = (input: Partial<Tallies> | null): Tallies => {
  const tallies = createEmptyTallies();

  if (!input) {
    return tallies;
  }

  for (const contraptionId of CONTRAPTION_ORDER) {
    const count = input[contraptionId] ?? 0;
    tallies[contraptionId] = Math.max(0, count);
  }

  return tallies;
};

export const getLeader = (tallies: Tallies): string => {
  const normalized = normalizeTallies(tallies);
  let leaderId = CONTRAPTION_ORDER[0];
  let leaderCount = normalized[leaderId] ?? 0;

  for (const contraptionId of CONTRAPTION_ORDER) {
    const count = normalized[contraptionId] ?? 0;
    if (count > leaderCount) {
      leaderId = contraptionId;
      leaderCount = count;
    }
  }

  return leaderId;
};

export const applyVoteChange = (
  tallies: Tallies,
  previousContraptionId: string | null,
  nextContraptionId: string
): Tallies => {
  const nextTallies = normalizeTallies(tallies);

  if (previousContraptionId === nextContraptionId) {
    return nextTallies;
  }

  if (previousContraptionId && previousContraptionId in nextTallies) {
    nextTallies[previousContraptionId] = Math.max(
      0,
      nextTallies[previousContraptionId] - 1
    );
  }

  nextTallies[nextContraptionId] = (nextTallies[nextContraptionId] ?? 0) + 1;
  return nextTallies;
};

export const createResolutionSnapshot = (
  tallies: Tallies,
  seed: string,
  resolvedAt = new Date().toISOString()
): ResolutionSnapshot => {
  const winningContraptionId = getLeader(tallies);
  const winningContraption = getContraption(winningContraptionId);

  if (!winningContraption) {
    throw new Error(`Unknown winning contraption ${winningContraptionId}`);
  }

  const result = resolveContraption(CHALLENGE, winningContraption, seed);

  return {
    consequence: result.consequence,
    label: result.label,
    outcome: result.outcome,
    resolvedAt,
    roll: result.roll,
    summary: result.summary,
    winningContraptionId,
    winningContraption,
    zones: result.zones,
  };
};
