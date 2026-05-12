import { create } from 'zustand';
import type { Dataset } from '../types';
import { dataAPI } from '../api';

interface DataState {
  datasets: Dataset[];
  currentDataset: Dataset | null;
  loading: boolean;
  fetchDatasets: () => Promise<void>;
  setCurrentDataset: (dataset: Dataset | null) => void;
  deleteDataset: (id: number) => Promise<void>;
}

export const useDataStore = create<DataState>((set, get) => ({
  datasets: [],
  currentDataset: null,
  loading: false,

  fetchDatasets: async () => {
    set({ loading: true });
    try {
      const res = await dataAPI.listDatasets();
      set({ datasets: res.data, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  setCurrentDataset: (dataset) => set({ currentDataset: dataset }),

  deleteDataset: async (id) => {
    await dataAPI.deleteDataset(id);
    const { datasets } = get();
    set({ datasets: datasets.filter((d) => d.id !== id) });
  },
}));
