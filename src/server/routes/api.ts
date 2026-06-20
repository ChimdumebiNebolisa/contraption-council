import { context, redis } from '@devvit/web/server';
import { Hono } from 'hono';
import { CHALLENGE, getContraption } from '../../shared/challenge';
import { resolveContraption, resultFromOutcome } from '../../shared/resolver';
import {
  createEmptyTallies,
  createResolutionSnapshot,
  getLeader,
  normalizeTallies,
} from '../../shared/tally';
import type {
  ApiErrorResponse,
  GameStateResponse,
  ResolutionSnapshot,
  ResolveResponse,
  Tallies,
  CrossingOutcome,
  VoteRequest,
  VoteResponse,
} from '../../shared/types';

type RequestIdentity = {
  postId: string;
  userId: string | null;
  username: string | null;
  localDemo: boolean;
};

type LegacyResolutionSnapshot = Partial<ResolutionSnapshot> & {
  result?: { outcome?: string };
};

const LOCAL_POST_ID = 'local-demo-post';
const LOCAL_USER_ID = 'local-demo-user';

export const api = new Hono();

const getIdentity = (): RequestIdentity => {
  const hasPostContext = Boolean(context.postId);
  const postId = context.postId ?? LOCAL_POST_ID;
  const userId = context.userId ?? (!hasPostContext ? LOCAL_USER_ID : null);

  return {
    postId,
    userId,
    username: context.username ?? null,
    localDemo: !hasPostContext,
  };
};

const baseKey = (postId: string) => `cc:v2:${postId}:${CHALLENGE.id}`;
const talliesKey = (postId: string) => `${baseKey(postId)}:tallies`;
const votesKey = (postId: string) => `${baseKey(postId)}:votes`;
const resolutionKey = (postId: string) => `${baseKey(postId)}:resolution`;

const legacyOutcomeMap: Record<string, CrossingOutcome> = {
  success: 'clean',
  partial: 'messy',
  failure: 'failed',
};

const loadTallies = async (postId: string): Promise<Tallies> => {
  const rawTallies = await redis.hGetAll(talliesKey(postId));
  const tallies = createEmptyTallies();

  for (const [contraptionId, value] of Object.entries(rawTallies)) {
    if (!getContraption(contraptionId)) {
      continue;
    }

    const parsed = Number.parseInt(value, 10);
    tallies[contraptionId] = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  }

  return tallies;
};

const loadUserPick = async (
  postId: string,
  userId: string | null
): Promise<string | null> => {
  if (!userId) {
    return null;
  }

  const contraptionId = await redis.hGet(votesKey(postId), userId);
  return contraptionId && getContraption(contraptionId) ? contraptionId : null;
};

const loadResolution = async (
  postId: string
): Promise<ResolutionSnapshot | null> => {
  const rawResolution = await redis.get(resolutionKey(postId));
  if (!rawResolution) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawResolution) as LegacyResolutionSnapshot;

    if (!parsed.winningContraptionId) {
      return null;
    }

    const winningContraption = getContraption(parsed.winningContraptionId);
    if (!winningContraption) {
      return null;
    }

    if (
      parsed.zones &&
      typeof parsed.roll === 'number' &&
      parsed.outcome &&
      parsed.label &&
      parsed.summary &&
      parsed.consequence
    ) {
      return {
        consequence: parsed.consequence,
        label: parsed.label,
        outcome: parsed.outcome,
        resolvedAt: parsed.resolvedAt ?? new Date().toISOString(),
        roll: parsed.roll,
        summary: parsed.summary,
        winningContraption,
        winningContraptionId: parsed.winningContraptionId,
        zones: parsed.zones,
      };
    }

    const legacyOutcome =
      parsed.result?.outcome && legacyOutcomeMap[parsed.result.outcome]
        ? legacyOutcomeMap[parsed.result.outcome]
        : null;
    const result = legacyOutcome
      ? resultFromOutcome(winningContraption, legacyOutcome)
      : resolveContraption(CHALLENGE, winningContraption, postId);
    return {
      consequence: result.consequence,
      label: result.label,
      outcome: result.outcome,
      resolvedAt: parsed.resolvedAt ?? new Date().toISOString(),
      roll: result.roll,
      summary: result.summary,
      winningContraption,
      winningContraptionId: parsed.winningContraptionId,
      zones: result.zones,
    };
  } catch (error) {
    console.error(`Failed to parse resolution snapshot: ${error}`);
    return null;
  }
};

const getViewer = (identity: RequestIdentity): GameStateResponse['viewer'] => {
  if (identity.localDemo) {
    return {
      mode: 'local-demo',
      label: 'Local demo user',
    };
  }

  if (!identity.userId) {
    return {
      mode: 'signed-out',
      label: 'Signed out',
    };
  }

  return {
    mode: 'reddit',
    label: identity.username ?? 'Reddit user',
  };
};

const getGameState = async (
  identity: RequestIdentity
): Promise<GameStateResponse> => {
  const [storedTallies, userPickId, resolution] = await Promise.all([
    loadTallies(identity.postId),
    loadUserPick(identity.postId, identity.userId),
    loadResolution(identity.postId),
  ]);
  const tallies = normalizeTallies(storedTallies);

  return {
    challenge: CHALLENGE,
    tallies,
    leaderId: resolution?.winningContraptionId ?? getLeader(tallies),
    userPickId,
    resolution,
    localDemo: identity.localDemo,
    viewer: getViewer(identity),
  };
};

const saveTallyCount = async (
  postId: string,
  contraptionId: string,
  count: number
) => {
  await redis.hSet(talliesKey(postId), {
    [contraptionId]: String(Math.max(0, count)),
  });
};

api.get('/state', async (c) => {
  try {
    return c.json(await getGameState(getIdentity()));
  } catch (error) {
    console.error(`State API failed: ${error}`);
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Could not load game state.' },
      500
    );
  }
});

api.post('/vote', async (c) => {
  const identity = getIdentity();

  if (!identity.userId) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Sign in to Reddit before choosing.' },
      401
    );
  }

  const body = (await c.req.json().catch(() => null)) as VoteRequest | null;
  if (!body || !getContraption(body.contraptionId)) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid contraption choice.' },
      400
    );
  }

  if (await loadResolution(identity.postId)) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'This challenge has already been resolved.' },
      409
    );
  }

  const previousContraptionId = await redis.hGet(
    votesKey(identity.postId),
    identity.userId
  );

  if (previousContraptionId !== body.contraptionId) {
    if (previousContraptionId && getContraption(previousContraptionId)) {
      const previousCount = Number.parseInt(
        (await redis.hGet(talliesKey(identity.postId), previousContraptionId)) ??
          '0',
        10
      );
      await saveTallyCount(
        identity.postId,
        previousContraptionId,
        Number.isFinite(previousCount) ? previousCount - 1 : 0
      );
    }

    const nextCount = Number.parseInt(
      (await redis.hGet(talliesKey(identity.postId), body.contraptionId)) ?? '0',
      10
    );
    await saveTallyCount(
      identity.postId,
      body.contraptionId,
      Number.isFinite(nextCount) ? nextCount + 1 : 1
    );
    await redis.hSet(votesKey(identity.postId), {
      [identity.userId]: body.contraptionId,
    });
  }

  return c.json<VoteResponse>({
    status: 'ok',
    state: await getGameState(identity),
  });
});

api.post('/demo-resolve', async (c) => {
  const identity = getIdentity();
  const existingResolution = await loadResolution(identity.postId);

  if (!identity.localDemo && !identity.userId) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Sign in to start this crossing.' },
      401
    );
  }

  if (!existingResolution) {
    const tallies = await loadTallies(identity.postId);
    const snapshot = createResolutionSnapshot(tallies, identity.postId);
    await redis.set(resolutionKey(identity.postId), JSON.stringify(snapshot));
  }

  return c.json<ResolveResponse>({
    status: 'ok',
    state: await getGameState(identity),
  });
});
