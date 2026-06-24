import { generateDataset } from './generator';
import type { Property } from './types';

// Build the dataset once. Deterministic, so it is stable across reloads.
let cache: Property[] | null = null;

export function getProperties(): Property[] {
  if (!cache) cache = generateDataset();
  return cache;
}

export const ZONE_NAME = 'Sample Zone — illustrative Lahore';
