import { create } from 'zustand';
import type { FestivalId } from './calendar';

interface FestivalPreview {
  /** A festival an admin is trying out from Admin → Festivals; it plays over the current page until stopped. */
  id: FestivalId | null;
  setId: (id: FestivalId | null) => void;
}

export const useFestivalPreview = create<FestivalPreview>((set) => ({
  id: null,
  setId: (id) => set({ id }),
}));
