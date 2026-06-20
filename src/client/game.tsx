import './index.css';

import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  Contraption,
  CrossingOutcome,
  CrossingZone,
  GameStateResponse,
  ResolveResponse,
  VoteResponse,
} from '../shared/types';
import {
  applyConfirmedState,
  changeContraption,
  confirmChoice,
  createInitialFlow,
  enterCouncil,
  finishReveal,
  getCouncilContraption,
  getViewerContraption,
  selectContraption,
  startReveal,
  viewChoices,
  type FlowState,
} from './gameFlow';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; state: GameStateResponse };

const crossingDelayMs = 1200;

const delay = (ms: number) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

const apiJson = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, {
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const payload = (await response.json()) as unknown;

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload && 'message' in payload
        ? String(payload.message)
        : null;

    throw new Error(
      message && message !== 'undefined'
        ? message
        : `Request failed with ${response.status}`
    );
  }

  return payload as T;
};

const outcomeTone = (outcome: CrossingOutcome) => {
  if (outcome === 'clean') {
    return 'clean';
  }

  if (outcome === 'messy') {
    return 'messy';
  }

  return 'failed';
};

const totalVotesFor = (state: GameStateResponse) => {
  return Object.values(state.tallies).reduce((total, count) => total + count, 0);
};

const ContraptionIcon = ({ contraption }: { contraption: Contraption }) => {
  if (contraption.icon === 'balloon') {
    return (
      <svg viewBox="0 0 96 96" role="img" aria-label="Balloon Basket">
        <circle className="icon-balloon-a" cx="34" cy="24" r="15" />
        <circle className="icon-balloon-b" cx="58" cy="21" r="18" />
        <path className="icon-line" d="M34 39l8 27M58 39L51 66" />
        <rect className="icon-body" x="32" y="63" width="31" height="19" rx="6" />
      </svg>
    );
  }

  if (contraption.icon === 'sled') {
    return (
      <svg viewBox="0 0 96 96" role="img" aria-label="Spring Sled">
        <path className="icon-spring" d="M23 58c8-22 18 22 27 0s18 22 27 0" />
        <rect className="icon-body" x="25" y="38" width="48" height="20" rx="7" />
        <path className="icon-runner" d="M18 70h58" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 96 96" role="img" aria-label="Bridgeback Cart">
      <rect className="icon-body" x="18" y="39" width="59" height="23" rx="7" />
      <path className="icon-line" d="M24 39l12-14h28l12 14M30 62l34-23M64 62L30 39" />
      <circle className="icon-tire" cx="32" cy="68" r="8" />
      <circle className="icon-tire" cx="65" cy="68" r="8" />
    </svg>
  );
};

const CouncilSeal = () => (
  <div className="council-seal" aria-hidden="true">
    <span />
    <b>CC</b>
  </div>
);

const GameChrome = ({
  children,
  state,
}: {
  children: ReactNode;
  state: GameStateResponse;
}) => (
  <main className="game-shell">
    <div className="topbar">
      <div className="brand-lockup">
        <CouncilSeal />
        <div>
          <strong>Contraption Council</strong>
          <span>Challenge #{String(state.challenge.number).padStart(3, '0')}</span>
        </div>
      </div>
      <div className="vote-summary" aria-label={`${totalVotesFor(state)} council votes`}>
        <strong>{totalVotesFor(state)}</strong>
        <span>votes</span>
      </div>
    </div>
    {children}
  </main>
);

const ZoneStrip = ({
  running = false,
  zones,
  roll,
}: {
  running?: boolean;
  zones: CrossingZone[];
  roll?: number;
}) => (
  <div
    className={`crossing-strip ${running ? 'running' : ''}`}
    aria-label="Crossing zones"
  >
    <div className="crossing-zones">
      {zones.map((zone, index) => (
        <span
          className={`zone-segment ${zone.outcome}`}
          key={`${zone.outcome}-${index}`}
          style={{ flexGrow: zone.weight }}
        >
          {zone.label.replace(' Crossing', '')}
        </span>
      ))}
      {typeof roll === 'number' ? (
        <b
          className="crossing-marker"
          style={{ left: `${Math.min(98, Math.max(2, roll))}%` }}
        />
      ) : null}
    </div>
  </div>
);

const Badges = ({ contraption }: { contraption: Contraption }) => (
  <div className="badges" aria-label={`${contraption.name} traits`}>
    {contraption.badges.map((badge) => (
      <span key={badge}>{badge}</span>
    ))}
  </div>
);

const PrimaryButton = ({
  children,
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    className="primary-button"
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

const SecondaryButton = ({
  children,
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    className="secondary-button"
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

const IntroScreen = ({
  onStart,
  state,
}: {
  onStart: () => void;
  state: GameStateResponse;
}) => (
  <GameChrome state={state}>
    <section className="screen-panel intro-screen">
      <div className="hero-mark">
        <CouncilSeal />
      </div>
      <div className="screen-copy">
        <p className="screen-kicker">The Council Has Been Summoned</p>
        <h1>Today&apos;s Challenge: {state.challenge.title}</h1>
        <p>Three contraptions. One snack-crate crossing. The council decides.</p>
      </div>
      <PrimaryButton onClick={onStart}>Enter the Council</PrimaryButton>
    </section>
  </GameChrome>
);

const ChoiceCard = ({
  contraption,
  disabled,
  leader,
  onChoose,
  resolved,
  selected,
  votes,
}: {
  contraption: Contraption;
  disabled: boolean;
  leader: boolean;
  onChoose: (contraptionId: string) => void;
  resolved: boolean;
  selected: boolean;
  votes: number;
}) => (
  <article className={`choice-card ${selected ? 'selected' : ''}`}>
    <div className="choice-main">
      <div className={`choice-icon ${contraption.icon}`}>
        <ContraptionIcon contraption={contraption} />
      </div>
      <div>
        <div className="choice-title-row">
          <h2>{contraption.name}</h2>
          {leader ? <span className="leader-pill">Council leader</span> : null}
        </div>
        <p>{contraption.tradeoff}</p>
        <Badges contraption={contraption} />
      </div>
    </div>

    <div className="choice-action">
      <span>{votes} votes</span>
      {resolved ? (
        <span className="complete-pill">Crossing Complete</span>
      ) : (
        <button disabled={disabled} onClick={() => onChoose(contraption.id)} type="button">
          Choose
        </button>
      )}
    </div>
  </article>
);

const ChoiceScreen = ({
  flow,
  onBackToResult,
  onChoose,
  state,
}: {
  flow: FlowState;
  onBackToResult: () => void;
  onChoose: (contraptionId: string) => void;
  state: GameStateResponse;
}) => (
  <GameChrome state={state}>
    <section className="screen-panel choice-screen" aria-label="Contraption choices">
      <div className="prompt-row">
        <h1>{state.challenge.prompt}</h1>
        {state.resolution ? (
          <SecondaryButton onClick={onBackToResult}>Back to Council</SecondaryButton>
        ) : null}
      </div>
      <div className="choices">
        {state.challenge.contraptions.map((contraption) => (
          <ChoiceCard
            contraption={contraption}
            disabled={state.viewer.mode === 'signed-out'}
            key={contraption.id}
            leader={state.leaderId === contraption.id}
            onChoose={onChoose}
            resolved={Boolean(state.resolution)}
            selected={flow.draftContraptionId === contraption.id}
            votes={state.tallies[contraption.id] ?? 0}
          />
        ))}
      </div>
    </section>
  </GameChrome>
);

const ReviewScreen = ({
  confirming,
  contraption,
  onChange,
  onConfirm,
  state,
}: {
  confirming: boolean;
  contraption: Contraption;
  onChange: () => void;
  onConfirm: () => void;
  state: GameStateResponse;
}) => (
  <GameChrome state={state}>
    <section className="screen-panel review-screen">
      <p className="screen-kicker">Review Contraption</p>
      <div className="review-contraption">
        <div className={`choice-icon large ${contraption.icon}`}>
          <ContraptionIcon contraption={contraption} />
        </div>
        <div>
          <h1>{contraption.name}</h1>
          <p>{contraption.tradeoff}</p>
          <Badges contraption={contraption} />
        </div>
      </div>
      <div className="zone-card">
        <span>Crossing zones</span>
        <ZoneStrip zones={contraption.crossingZones} />
      </div>
      <div className="button-row">
        <SecondaryButton disabled={confirming} onClick={onChange}>
          Change Contraption
        </SecondaryButton>
        <PrimaryButton
          disabled={confirming || state.viewer.mode === 'signed-out'}
          onClick={onConfirm}
        >
          {confirming ? 'Confirming...' : 'Confirm Choice'}
        </PrimaryButton>
      </div>
      {state.viewer.mode === 'signed-out' ? (
        <p className="helper-copy">Sign in to Reddit before confirming.</p>
      ) : null}
    </section>
  </GameChrome>
);

const ConfirmedScreen = ({
  councilContraption,
  onChange,
  onStartCrossing,
  resolving,
  state,
  viewerContraption,
}: {
  councilContraption: Contraption | null;
  onChange: () => void;
  onStartCrossing: () => void;
  resolving: boolean;
  state: GameStateResponse;
  viewerContraption: Contraption | null;
}) => (
  <GameChrome state={state}>
    <section className="screen-panel confirmed-screen" aria-live="polite">
      <p className="screen-kicker">Choice confirmed</p>
      <h1>{viewerContraption?.name ?? 'Contraption'} is your choice.</h1>
      <div className="confirmation-grid">
        {viewerContraption ? (
          <div className="mini-contraption">
            <div className={`choice-icon ${viewerContraption.icon}`}>
              <ContraptionIcon contraption={viewerContraption} />
            </div>
            <div>
              <span>Your contraption</span>
              <strong>{viewerContraption.name}</strong>
            </div>
          </div>
        ) : null}
        {councilContraption ? (
          <div className="mini-contraption council-choice">
            <div className={`choice-icon ${councilContraption.icon}`}>
              <ContraptionIcon contraption={councilContraption} />
            </div>
            <div>
              <span>Council leader</span>
              <strong>{councilContraption.name}</strong>
            </div>
          </div>
        ) : null}
      </div>
      {viewerContraption && councilContraption?.id !== viewerContraption.id ? (
        <p className="helper-copy">
          Your choice is {viewerContraption.name}. The council leader is{' '}
          {councilContraption?.name}.
        </p>
      ) : (
        <p className="helper-copy">
          Start the Crossing resolves the council&apos;s leading contraption.
        </p>
      )}
      <div className="button-row">
        <SecondaryButton disabled={resolving} onClick={onChange}>
          Change Contraption
        </SecondaryButton>
        <PrimaryButton
          disabled={resolving || state.viewer.mode === 'signed-out'}
          onClick={onStartCrossing}
        >
          {resolving ? 'Crossing...' : 'Start the Crossing'}
        </PrimaryButton>
      </div>
    </section>
  </GameChrome>
);

const RevealingScreen = ({
  councilContraption,
  state,
}: {
  councilContraption: Contraption | null;
  state: GameStateResponse;
}) => {
  const resolution = state.resolution;
  const zones = resolution?.zones ?? councilContraption?.crossingZones ?? [];

  return (
    <GameChrome state={state}>
      <section className="screen-panel reveal-screen" aria-live="polite">
        <p className="screen-kicker">Crossing...</p>
        {councilContraption ? (
          <div className="reveal-focus">
            <div className={`choice-icon huge ${councilContraption.icon}`}>
              <ContraptionIcon contraption={councilContraption} />
            </div>
            <h1>The council chose {councilContraption.name}.</h1>
          </div>
        ) : null}
        {zones.length > 0 ? (
          <ZoneStrip running zones={zones} roll={resolution?.roll} />
        ) : null}
      </section>
    </GameChrome>
  );
};

const ResultScreen = ({
  onViewChoices,
  state,
}: {
  onViewChoices: () => void;
  state: GameStateResponse;
}) => {
  const { resolution } = state;

  if (!resolution) {
    return null;
  }

  return (
    <GameChrome state={state}>
      <section
        className={`screen-panel result-screen ${outcomeTone(resolution.outcome)}`}
        aria-live="polite"
      >
        <p className="screen-kicker">Crossing Complete</p>
        <div className="result-title">
          <h1>{resolution.label}</h1>
          <p>The council chose {resolution.winningContraption.name}.</p>
        </div>
        <div className="result-visual">
          <div className={`choice-icon large ${resolution.winningContraption.icon}`}>
            <ContraptionIcon contraption={resolution.winningContraption} />
          </div>
          <ZoneStrip zones={resolution.zones} roll={resolution.roll} />
        </div>
        <p>{resolution.summary}</p>
        <p className="consequence">{resolution.consequence}</p>
        <small>Challenge #002 coming soon.</small>
        <SecondaryButton onClick={onViewChoices}>View Choices</SecondaryButton>
      </section>
    </GameChrome>
  );
};

const App = () => {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [flow, setFlow] = useState<FlowState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [resolving, setResolving] = useState(false);

  const loadGame = async () => {
    try {
      setLoadState({ status: 'loading' });
      setActionError(null);
      const state = await apiJson<GameStateResponse>('/api/state');
      setFlow(createInitialFlow(state));
      setLoadState({ status: 'ready', state });
    } catch (error) {
      setLoadState({
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Could not load the game.',
      });
    }
  };

  useEffect(() => {
    void loadGame();
  }, []);

  const updateReadyState = (state: GameStateResponse) => {
    setLoadState({ status: 'ready', state });
  };

  const confirmSelectedChoice = async () => {
    if (!flow) {
      return;
    }

    const { voteIntent } = confirmChoice(flow);

    if (!voteIntent) {
      return;
    }

    try {
      setConfirming(true);
      setActionError(null);
      const response = await apiJson<VoteResponse>('/api/vote', {
        method: 'POST',
        body: JSON.stringify(voteIntent),
      });
      updateReadyState(response.state);
      setFlow(applyConfirmedState(response.state));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not confirm your choice.'
      );
    } finally {
      setConfirming(false);
    }
  };

  const startCrossing = async () => {
    if (!flow || loadState.status !== 'ready') {
      return;
    }

    if (loadState.state.resolution) {
      setFlow(finishReveal(loadState.state));
      return;
    }

    try {
      setResolving(true);
      setActionError(null);
      const response = await apiJson<ResolveResponse>('/api/demo-resolve', {
        method: 'POST',
      });
      updateReadyState(response.state);
      setFlow(startReveal(flow, response.state));
      await delay(crossingDelayMs);
      setFlow(finishReveal(response.state));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not start the crossing.'
      );
    } finally {
      setResolving(false);
    }
  };

  if (loadState.status === 'loading') {
    return (
      <main className="game-shell">
        <div className="loading-card">Summoning the council...</div>
      </main>
    );
  }

  if (loadState.status === 'error') {
    return (
      <main className="game-shell">
        <div className="error-card">
          <h1>Contraption Council</h1>
          <p>{loadState.message}</p>
          <PrimaryButton onClick={loadGame}>Retry</PrimaryButton>
        </div>
      </main>
    );
  }

  if (!flow) {
    return (
      <main className="game-shell">
        <div className="loading-card">Summoning the council...</div>
      </main>
    );
  }

  const state = loadState.state;
  const viewerContraption = getViewerContraption(flow, state);
  const councilContraption = getCouncilContraption(state);

  return (
    <>
      {actionError ? <div className="notice error">{actionError}</div> : null}
      {flow.screen === 'intro' ? (
        <IntroScreen
          onStart={() => setFlow(enterCouncil(flow, state))}
          state={state}
        />
      ) : null}
      {flow.screen === 'choosing' ? (
        <ChoiceScreen
          flow={flow}
          onBackToResult={() => setFlow(finishReveal(state))}
          onChoose={(contraptionId) => {
            const transition = selectContraption(flow, contraptionId);
            setFlow(transition.flow);
          }}
          state={state}
        />
      ) : null}
      {flow.screen === 'reviewing' && viewerContraption ? (
        <ReviewScreen
          confirming={confirming}
          contraption={viewerContraption}
          onChange={() => setFlow(changeContraption(flow))}
          onConfirm={() => void confirmSelectedChoice()}
          state={state}
        />
      ) : null}
      {flow.screen === 'confirmed' ? (
        <ConfirmedScreen
          councilContraption={councilContraption}
          onChange={() => setFlow(changeContraption(flow))}
          onStartCrossing={() => void startCrossing()}
          resolving={resolving}
          state={state}
          viewerContraption={viewerContraption}
        />
      ) : null}
      {flow.screen === 'revealing' ? (
        <RevealingScreen councilContraption={councilContraption} state={state} />
      ) : null}
      {flow.screen === 'result' ? (
        <ResultScreen
          onViewChoices={() => setFlow(viewChoices(state))}
          state={state}
        />
      ) : null}
    </>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
