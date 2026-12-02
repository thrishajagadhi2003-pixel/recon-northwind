import { create } from "zustand";

// Zustand: edhu select panninom nu ninaivula vechukkum
export const useReconStore = create((set) => ({
  selectedId: null,
  select: (id) => set({ selectedId: id }),
}));