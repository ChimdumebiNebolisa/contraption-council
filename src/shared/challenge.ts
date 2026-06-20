import type { Challenge, Contraption, Stats } from './types';

const stats = (
  weight: number,
  stability: number,
  power: number,
  speed: number,
  risk: number
): Stats => ({
  weight,
  stability,
  power,
  speed,
  risk,
});

export const CHALLENGE: Challenge = {
  id: 'ravine-supply-run',
  number: 1,
  title: 'Ravine Supply Run',
  prompt: 'Which contraption carries the snack crates across?',
  tagline: 'Choose a contraption. Start the crossing.',
  requirements: [
    { stat: 'power', label: 'Power', mode: 'min', value: 7 },
    { stat: 'stability', label: 'Stability', mode: 'min', value: 6 },
    { stat: 'speed', label: 'Speed', mode: 'min', value: 5 },
    { stat: 'risk', label: 'Risk', mode: 'max', value: 5 },
  ],
  contraptions: [
    {
      id: 'bridgeback-cart',
      name: 'Bridgeback Cart',
      shortName: 'Cart',
      tradeoff: 'Safe but slow.',
      badges: ['Stable', 'Safe', 'Slow'],
      crossingZones: [
        { outcome: 'clean', label: 'Clean Crossing', weight: 70 },
        { outcome: 'messy', label: 'Messy Crossing', weight: 25 },
        { outcome: 'failed', label: 'Failed Crossing', weight: 5 },
      ],
      icon: 'cart',
      stats: stats(8, 9, 7, 5, 3),
    },
    {
      id: 'balloon-basket',
      name: 'Balloon Basket',
      shortName: 'Basket',
      tradeoff: 'Fast but shaky.',
      badges: ['Light', 'Fast', 'Shaky'],
      crossingZones: [
        { outcome: 'clean', label: 'Clean Crossing', weight: 25 },
        { outcome: 'messy', label: 'Messy Crossing', weight: 35 },
        { outcome: 'failed', label: 'Failed Crossing', weight: 40 },
      ],
      icon: 'balloon',
      stats: stats(3, 3, 4, 9, 8),
    },
    {
      id: 'spring-sled',
      name: 'Spring Sled',
      shortName: 'Sled',
      tradeoff: 'Powerful but risky.',
      badges: ['Fast', 'Powerful', 'Risky'],
      crossingZones: [
        { outcome: 'clean', label: 'Clean Crossing', weight: 45 },
        { outcome: 'messy', label: 'Messy Crossing', weight: 40 },
        { outcome: 'failed', label: 'Failed Crossing', weight: 15 },
      ],
      icon: 'sled',
      stats: stats(5, 6, 9, 8, 7),
    },
  ],
};

export const CONTRAPTION_ORDER = CHALLENGE.contraptions.map(
  (contraption) => contraption.id
);

export const getContraption = (
  contraptionId: string
): Contraption | undefined => {
  return CHALLENGE.contraptions.find(
    (contraption) => contraption.id === contraptionId
  );
};
