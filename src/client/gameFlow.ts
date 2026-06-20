import { getContraption } from '../shared/challenge';
import type { Contraption, GameStateResponse } from '../shared/types';

export type ClientScreen =
  | 'intro'
  | 'choosing'
  | 'reviewing'
  | 'confirmed'
  | 'revealing'
  | 'result';

export type FlowState = {
  screen: ClientScreen;
  draftContraptionId: string | null;
};

export type VoteIntent = {
  contraptionId: string;
};

export const createInitialFlow = (state: GameStateResponse): FlowState => {
  if (state.resolution) {
    return {
      screen: 'result',
      draftContraptionId: state.userPickId,
    };
  }

  if (state.userPickId) {
    return {
      screen: 'confirmed',
      draftContraptionId: state.userPickId,
    };
  }

  return {
    screen: 'intro',
    draftContraptionId: null,
  };
};

export const enterCouncil = (
  flow: FlowState,
  state: GameStateResponse
): FlowState => {
  if (state.resolution) {
    return {
      ...flow,
      screen: 'result',
    };
  }

  return {
    ...flow,
    screen: 'choosing',
    draftContraptionId: state.userPickId,
  };
};

export const selectContraption = (
  flow: FlowState,
  contraptionId: string
): { flow: FlowState; voteIntent: null } => {
  return {
    flow: {
      ...flow,
      screen: 'reviewing',
      draftContraptionId: contraptionId,
    },
    voteIntent: null,
  };
};

export const changeContraption = (flow: FlowState): FlowState => {
  return {
    ...flow,
    screen: 'choosing',
  };
};

export const confirmChoice = (
  flow: FlowState
): { flow: FlowState; voteIntent: VoteIntent | null } => {
  if (flow.screen !== 'reviewing' || !flow.draftContraptionId) {
    return { flow, voteIntent: null };
  }

  return {
    flow,
    voteIntent: {
      contraptionId: flow.draftContraptionId,
    },
  };
};

export const applyConfirmedState = (state: GameStateResponse): FlowState => {
  if (state.resolution) {
    return {
      screen: 'result',
      draftContraptionId: state.userPickId,
    };
  }

  return {
    screen: 'confirmed',
    draftContraptionId: state.userPickId,
  };
};

export const startReveal = (
  flow: FlowState,
  state: GameStateResponse
): FlowState => {
  if (!state.resolution) {
    return {
      ...flow,
      screen: 'revealing',
    };
  }

  return {
    screen: 'revealing',
    draftContraptionId: state.userPickId ?? flow.draftContraptionId,
  };
};

export const finishReveal = (state: GameStateResponse): FlowState => {
  return {
    screen: 'result',
    draftContraptionId: state.userPickId,
  };
};

export const viewChoices = (state: GameStateResponse): FlowState => {
  return {
    screen: 'choosing',
    draftContraptionId: state.userPickId,
  };
};

export const getViewerContraption = (
  flow: FlowState,
  state: GameStateResponse
): Contraption | null => {
  const contraptionId = flow.draftContraptionId ?? state.userPickId;

  return contraptionId ? getContraption(contraptionId) ?? null : null;
};

export const getCouncilContraption = (
  state: GameStateResponse
): Contraption | null => {
  if (state.resolution) {
    return state.resolution.winningContraption;
  }

  return getContraption(state.leaderId) ?? null;
};
