export type StatKey = 'weight' | 'stability' | 'power' | 'speed' | 'risk';

export type CheckStatKey = Exclude<StatKey, 'weight'>;

export type CrossingOutcome = 'clean' | 'messy' | 'failed';

export type Stats = Record<StatKey, number>;

export type Requirement = {
  stat: CheckStatKey;
  label: string;
  mode: 'min' | 'max';
  value: number;
};

export type Contraption = {
  id: string;
  name: string;
  shortName: string;
  tradeoff: string;
  badges: string[];
  crossingZones: CrossingZone[];
  icon: 'cart' | 'balloon' | 'sled';
  stats: Stats;
};

export type Challenge = {
  id: string;
  number: number;
  title: string;
  prompt: string;
  tagline: string;
  contraptions: Contraption[];
  requirements: Requirement[];
};

export type RequirementCheck = {
  stat: CheckStatKey;
  label: string;
  mode: 'min' | 'max';
  threshold: number;
  actual: number;
  passed: boolean;
};

export type CrossingZone = {
  outcome: CrossingOutcome;
  label: string;
  weight: number;
};

export type ResolverResult = {
  contraptionId: string;
  consequence: string;
  label: string;
  outcome: CrossingOutcome;
  roll: number;
  summary: string;
  zones: CrossingZone[];
};

export type Tallies = Record<string, number>;

export type ResolutionSnapshot = {
  consequence: string;
  label: string;
  outcome: CrossingOutcome;
  resolvedAt: string;
  roll: number;
  summary: string;
  winningContraption: Contraption;
  winningContraptionId: string;
  zones: CrossingZone[];
};

export type GameStateResponse = {
  challenge: Challenge;
  tallies: Tallies;
  leaderId: string;
  userPickId: string | null;
  resolution: ResolutionSnapshot | null;
  localDemo: boolean;
  viewer: {
    mode: 'reddit' | 'local-demo' | 'signed-out';
    label: string;
  };
};

export type ApiErrorResponse = {
  status: 'error';
  message: string;
};

export type VoteRequest = {
  contraptionId: string;
};

export type VoteResponse = {
  status: 'ok';
  state: GameStateResponse;
};

export type ResolveResponse = {
  status: 'ok';
  state: GameStateResponse;
};
