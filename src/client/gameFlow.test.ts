import { describe, expect, it } from 'vitest';
import { CHALLENGE, getContraption } from '../shared/challenge';
import { createEmptyTallies, createResolutionSnapshot } from '../shared/tally';
import type { GameStateResponse } from '../shared/types';
import {
  applyConfirmedState,
  changeContraption,
  confirmChoice,
  createInitialFlow,
  finishReveal,
  getCouncilContraption,
  selectContraption,
} from './gameFlow';

const makeState = (
  overrides: Partial<GameStateResponse> = {}
): GameStateResponse => {
  const tallies = createEmptyTallies();

  return {
    challenge: CHALLENGE,
    tallies,
    leaderId: 'bridgeback-cart',
    userPickId: null,
    resolution: null,
    localDemo: true,
    viewer: {
      mode: 'local-demo',
      label: 'Local player',
    },
    ...overrides,
  };
};

describe('game flow', () => {
  it('selects a contraption locally without creating a vote intent', () => {
    const initial = createInitialFlow(makeState());
    const transition = selectContraption(initial, 'spring-sled');

    expect(transition.flow).toEqual({
      screen: 'reviewing',
      draftContraptionId: 'spring-sled',
    });
    expect(transition.voteIntent).toBeNull();
  });

  it('creates a vote intent only when confirming a reviewed contraption', () => {
    const initial = createInitialFlow(makeState());
    const selected = selectContraption(initial, 'balloon-basket').flow;

    expect(confirmChoice(initial).voteIntent).toBeNull();
    expect(confirmChoice(selected).voteIntent).toEqual({
      contraptionId: 'balloon-basket',
    });
  });

  it('returns from review to the choice screen without changing the draft', () => {
    const selected = selectContraption(
      createInitialFlow(makeState()),
      'bridgeback-cart'
    ).flow;

    expect(changeContraption(selected)).toEqual({
      screen: 'choosing',
      draftContraptionId: 'bridgeback-cart',
    });
  });

  it('loads an unresolved saved pick into the confirmed screen', () => {
    expect(
      createInitialFlow(makeState({ userPickId: 'spring-sled' }))
    ).toEqual({
      screen: 'confirmed',
      draftContraptionId: 'spring-sled',
    });
  });

  it('loads a stored result snapshot directly into the result screen', () => {
    const tallies = createEmptyTallies();
    tallies['bridgeback-cart'] = 2;
    const resolution = createResolutionSnapshot(
      tallies,
      'resolved-post',
      '2026-06-20T00:00:00.000Z'
    );

    expect(
      createInitialFlow(
        makeState({
          userPickId: 'spring-sled',
          resolution,
        })
      )
    ).toEqual({
      screen: 'result',
      draftContraptionId: 'spring-sled',
    });
  });

  it('uses the council resolved contraption instead of the viewer pick', () => {
    const tallies = createEmptyTallies();
    tallies['bridgeback-cart'] = 3;
    const resolution = createResolutionSnapshot(
      tallies,
      'council-post',
      '2026-06-20T00:00:00.000Z'
    );
    const state = makeState({
      leaderId: 'bridgeback-cart',
      userPickId: 'spring-sled',
      resolution,
    });

    expect(getContraption(state.userPickId ?? '')?.name).toBe('Spring Sled');
    expect(getCouncilContraption(state)?.name).toBe('Bridgeback Cart');
    expect(finishReveal(state)).toEqual({
      screen: 'result',
      draftContraptionId: 'spring-sled',
    });
  });

  it('keeps confirmed state after a successful unresolved vote', () => {
    expect(
      applyConfirmedState(makeState({ userPickId: 'balloon-basket' }))
    ).toEqual({
      screen: 'confirmed',
      draftContraptionId: 'balloon-basket',
    });
  });
});
