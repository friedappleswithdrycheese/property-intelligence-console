import type { Flag } from '../data/types';

export const palette = {
  teal: '#0F4C5C',
  teal2: '#1C7293',
  teal3: '#2A9D8F',
  gold: '#E8A33D',
  goldDk: '#C9821E',
  ink: '#12262C',
  muted: '#5B7780',
  paper: '#F4F7F8',
  ice: '#CFE3E8',
  card: '#FFFFFF',
  tint: '#E9F0F2',
  line: '#DDE6E9',
  brick: '#B4502E',
} as const;

// Flag colours per the design system.
export const flagColor: Record<Flag, string> = {
  undervalued: palette.goldDk,
  unassessed: palette.brick,
  'stale-owner': palette.teal2,
  'commercial-use': '#1F7A6F', // teal3-dark
  consistent: palette.teal3,
};

export const flagLabel: Record<Flag, string> = {
  undervalued: 'Undervalued',
  unassessed: 'Unassessed',
  'stale-owner': 'Stale owner',
  'commercial-use': 'Commercial use',
  consistent: 'Consistent',
};

// Chart palette (categorical, teal-forward).
export const chartColors = [
  palette.teal2,
  palette.gold,
  palette.teal3,
  palette.brick,
  palette.teal,
  palette.muted,
];
