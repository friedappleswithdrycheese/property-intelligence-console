import { create } from 'zustand';
import type { Flag, Category, PaymentStatus } from '../data/types';

export type ExplorerFilters = {
  search: string;
  locality: string | 'all';
  flag: Flag | 'all';
  category: Category | 'all';
  payment: PaymentStatus | 'all';
};

type AppState = {
  // Cosmetic zone selector (single sample zone in this demo).
  zone: string;

  // Method panel (global "How this works").
  methodOpen: boolean;
  openMethod: () => void;
  closeMethod: () => void;

  // Selected property for Property 360.
  selectedId: string | null;
  selectProperty: (id: string | null) => void;

  // Explorer filters (shared so Reconciliation/Overview can deep-link).
  filters: ExplorerFilters;
  setFilters: (f: Partial<ExplorerFilters>) => void;
  resetFilters: () => void;

  // Officer worklist (sample): ids added via "Add to worklist".
  worklist: Set<string>;
  toggleWorklist: (id: string) => void;

  // Guided tour.
  tourActive: boolean;
  tourStep: number;
  startTour: () => void;
  stopTour: () => void;
  setTourStep: (n: number) => void;

  // Toasts.
  toast: string | null;
  showToast: (msg: string) => void;
  clearToast: () => void;
};

const defaultFilters: ExplorerFilters = {
  search: '',
  locality: 'all',
  flag: 'all',
  category: 'all',
  payment: 'all',
};

export const useStore = create<AppState>((set) => ({
  zone: 'Sample Zone — illustrative Lahore',

  methodOpen: false,
  openMethod: () => set({ methodOpen: true }),
  closeMethod: () => set({ methodOpen: false }),

  selectedId: null,
  selectProperty: (id) => set({ selectedId: id }),

  filters: defaultFilters,
  setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
  resetFilters: () => set({ filters: defaultFilters }),

  worklist: new Set<string>(),
  toggleWorklist: (id) =>
    set((s) => {
      const next = new Set(s.worklist);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { worklist: next };
    }),

  tourActive: false,
  tourStep: 0,
  startTour: () => set({ tourActive: true, tourStep: 0 }),
  stopTour: () => set({ tourActive: false }),
  setTourStep: (n) => set({ tourStep: n }),

  toast: null,
  showToast: (msg) => set({ toast: msg }),
  clearToast: () => set({ toast: null }),
}));
