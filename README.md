# Contraption Council

Decide together. Face the crossing.

Contraption Council is a Reddit-native daily challenge. One Reddit post presents one snack-crate crossing, the council chooses one fictional contraption, and the stored result reveals how the crossing went.

## Project Pitch

The first challenge is **Ravine Supply Run**. Players answer one compact prompt:

> Which contraption carries the snack crates across?

The three seeded choices are:

- **Bridgeback Cart**: safe but slow
- **Balloon Basket**: fast but shaky
- **Spring Sled**: powerful but risky

Each contraption has three deterministic crossing zones: **Clean Crossing**, **Messy Crossing**, and **Failed Crossing**. Stronger contraptions have larger clean zones, but the final crossing result is computed once server-side and stored.

## How To Play

1. Open the Contraption Council post.
2. Choose one of the three contraptions.
3. Change your choice any time before the crossing starts.
4. Press **Start the Crossing**.
5. Watch the compact crossing reveal.

After resolution, the app shows the winning contraption, crossing outcome, short consequence, and **Challenge #002 coming soon**.

## Why It Is Reddit-Native

The game is shaped around a single Reddit post: one challenge, three choices, one council result. The playable moment appears before the comment thread so Reddit users can choose quickly, then discuss the result below the post.

## Why It Fits The Hackathon

This MVP is a Reddit Games with a Hook entry: a compact decision, shared subreddit state, a suspenseful reveal, and a persistent result that can be shown without waiting for a daily timer.

## MVP Scope

Included:

- One seeded challenge, Ravine Supply Run
- Three complete contraption choices
- Server-side vote storage
- One vote per user
- Vote changes before resolution
- Council leader and vote tallies
- Deterministic crossing-zone resolver
- Stored result snapshot after resolution
- Mobile-first staged screenflow
- Internal crossing action for private play sessions
- Idempotent Devvit install/upgrade post seeding for playtest setup

## Intentionally Cut

- No five-slot assembly system
- No fifteen individual part options
- No requirement grid or stat dashboard
- No AI-generated content
- No free-form comment parsing
- No user-generated part text
- No physics engine
- No daily scheduler
- No web sockets
- No cross-subreddit tracking
- No rewards, profiles, streaks, points, prizes, tokens, currency, or money mechanics

## Safety And Risk Guardrails

Contraptions are fictional, cartoonish, and safe. The challenge avoids real-world construction instructions, weapons, gore, injury, copyrighted characters, brand assets, and prize mechanics. The crossing reveal has no money, tokens, rewards, prizes, or currency mechanics.

## How The Crossing Reveal Works

When the crossing starts, the server resolves the current council leader. It computes a deterministic roll from stable inputs:

- Reddit post id
- Challenge id
- Winning contraption id

That roll maps into the winning contraption's weighted crossing zones. The full result snapshot is stored in Redis. Refreshing the post reads the stored snapshot and does not reroll.

## How To Run Locally

Install dependencies:

```sh
npm install
```

Run a Devvit playtest:

```sh
npm run dev
```

`npm run dev` calls `devvit playtest`. It may require an existing Devvit login and app setup. This repository does not perform any login, publishing, or production deployment action by itself.

In a Devvit playtest, the app seeds one **Contraption Council: Ravine Supply Run** custom post per subreddit/challenge using Redis. This avoids relying on Reddit web clients to expose the Devvit subreddit menu item during playtests.

## How To Test

```sh
npm run type-check
npm run lint
npm test
npm run build
```

## How To Start The Crossing

Open the app and press **Start the Crossing**. The control resolves the current council leader and stores a crossing snapshot. After resolution, votes are blocked and the result is rendered from the stored snapshot rather than recomputed from later tallies.

Internally this still uses an MVP crossing endpoint and does not claim production moderator security. If a production launch is pursued, replace it with a true moderator-gated action.

## Local Fallback

When no Reddit `postId` is available, the server uses:

- `local-demo-post`
- `local-demo-user`

This fallback is only for local contexts where Devvit request context is missing. If a real Reddit post context exists but no `userId` is present, the user can view the game but cannot vote.

The Devvit app slug is `contraptioncc` because Devvit app names must be 16 characters or fewer. The displayed product name remains Contraption Council.

## Known Limitations

- The internal crossing endpoint is not moderator-gated in this MVP.
- The Devvit subreddit menu item is still configured, but the current Reddit web playtest surface did not reliably expose it in the checked mobile-width browser. The install/upgrade trigger seeds the first post instead.
- Browser automation can visually verify the Reddit-hosted app render, but may not DOM-inspect or reliably click inside Reddit's Devvit app surface because it is hosted through an opaque/cross-origin Reddit app frame.
- Vote updates use a read/update/write flow in Redis hashes. Tally counts are floored at zero, but simultaneous vote changes can still race because this MVP does not use Redis transactions.
- There is no automated daily challenge rotation.
- There is no production deployment or public Reddit post created by this repo.
- npm currently reports upstream dependency audit findings in the Devvit/tooling dependency tree. They were not auto-fixed because a broad `npm audit fix --force` could change template-critical packages.
