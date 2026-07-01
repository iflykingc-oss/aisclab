import { defineStore } from "pinia";
import { store } from "@/store";

export interface FavoriteItem {
  id: string;
  name: string;
  type: "material" | "template" | "category";
  thumbnail?: string;
  route?: string;
  createdAt: number;
}

interface FavoritesState {
  items: FavoriteItem[];
}

const STORAGE_KEY = "app-favorites";

function loadFromStorage(): FavoriteItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(items: FavoriteItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export const useFavoritesStore = defineStore("favorites", {
  state: (): FavoritesState => ({
    items: loadFromStorage()
  }),

  getters: {
    getFavorites: (state): FavoriteItem[] => state.items,
    isFavorite: (state) => (id: string) => state.items.some(f => f.id === id)
  },

  actions: {
    add(item: Omit<FavoriteItem, "createdAt">) {
      if (this.items.some(f => f.id === item.id)) return;
      this.items.unshift({ ...item, createdAt: Date.now() });
      saveToStorage(this.items);
    },

    remove(id: string) {
      this.items = this.items.filter(f => f.id !== id);
      saveToStorage(this.items);
    },

    toggle(item: Omit<FavoriteItem, "createdAt">) {
      if (this.isFavorite(item.id)) {
        this.remove(item.id);
      } else {
        this.add(item);
      }
    }
  }
});

export function useFavoritesStoreHook() {
  return useFavoritesStore(store);
}
