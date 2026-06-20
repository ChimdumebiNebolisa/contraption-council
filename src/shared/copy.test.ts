import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const playerFacingSource = [
  'src/client/game.tsx',
  'src/shared/challenge.ts',
  'src/shared/resolver.ts',
]
  .map((filePath) => readFileSync(filePath, 'utf8'))
  .join('\n')
  .replaceAll('/api/demo-resolve', '');

describe('player-facing copy', () => {
  it('does not use banned casino or stale reveal terms', () => {
    const bannedTerms = [
      'spin',
      'wheel',
      'odds',
      'chance',
      'bet',
      'wager',
      'payout',
      'jackpot',
      'casino',
      'gamble',
      'trial',
      'test',
      'build',
      'locked',
      'demo',
    ];

    for (const term of bannedTerms) {
      expect(playerFacingSource.toLowerCase()).not.toContain(term);
    }
  });
});
