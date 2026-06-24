import { useMemo } from 'react';
import { getProperties } from '../data/seed';
import type { Property } from '../data/types';
import { computeZoneStats } from './selectors';

export function useDataset() {
  const properties = useMemo(() => getProperties(), []);
  const byId = useMemo(() => {
    const m = new Map<string, Property>();
    for (const p of properties) m.set(p.id, p);
    return m;
  }, [properties]);
  const stats = useMemo(() => computeZoneStats(properties), [properties]);
  return { properties, byId, stats };
}
