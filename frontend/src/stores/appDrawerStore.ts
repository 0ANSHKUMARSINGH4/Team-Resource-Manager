import { create } from 'zustand'
import { ALL_FEATURES, FEATURES_BY_ID } from '@/data/featuresCatalog'

const STORAGE_KEY = 'trm_pinned_features'

const DEFAULT_PINNED_IDS = ALL_FEATURES.filter((f) => f.isDefaultPinned).map((f) => f.id)

function getInitialPinnedIds(): string[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch (e) {
    console.warn('Failed to parse pinned features from storage', e)
  }
  return DEFAULT_PINNED_IDS
}

function savePinnedIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  } catch (e) {
    console.warn('Failed to persist pinned features to storage', e)
  }
}

interface AppDrawerState {
  pinnedIds: string[]
  searchQuery: string
  selectedCategory: string
  toastMessage: string | null

  setSearchQuery: (query: string) => void
  setSelectedCategory: (cat: string) => void
  pinFeature: (id: string, targetIndex?: number) => void
  unpinFeature: (id: string) => void
  reorderPinned: (sourceIndex: number, destinationIndex: number) => void
  resetToDefault: () => void
  pinAll: () => void
  clearDock: () => void
  clearToast: () => void
}

export const useAppDrawerStore = create<AppDrawerState>((set, get) => ({
  pinnedIds: getInitialPinnedIds(),
  searchQuery: '',
  selectedCategory: 'All',
  toastMessage: null,

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),

  pinFeature: (id: string, targetIndex?: number) => {
    const { pinnedIds } = get()
    if (!pinnedIds.includes(id)) {
      const updated = [...pinnedIds]
      if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= updated.length) {
        updated.splice(targetIndex, 0, id)
      } else {
        updated.push(id)
      }
      savePinnedIds(updated)
      const feature = FEATURES_BY_ID.get(id)
      set({
        pinnedIds: updated,
        toastMessage: `Dropped "${feature?.name || id}" into sidebar dock`,
      })
    }
  },

  unpinFeature: (id: string) => {
    const { pinnedIds } = get()
    const updated = pinnedIds.filter((item) => item !== id)
    savePinnedIds(updated)
    const feature = FEATURES_BY_ID.get(id)
    set({
      pinnedIds: updated,
      toastMessage: `Moved "${feature?.name || id}" to App Drawer storage`,
    })
  },

  reorderPinned: (sourceIndex: number, destinationIndex: number) => {
    const { pinnedIds } = get()
    if (
      sourceIndex < 0 ||
      sourceIndex >= pinnedIds.length ||
      destinationIndex < 0 ||
      destinationIndex >= pinnedIds.length
    ) {
      return
    }
    const updated = [...pinnedIds]
    const [moved] = updated.splice(sourceIndex, 1)
    updated.splice(destinationIndex, 0, moved)
    savePinnedIds(updated)
    set({
      pinnedIds: updated,
      toastMessage: 'Reordered sidebar dock items',
    })
  },

  resetToDefault: () => {
    savePinnedIds(DEFAULT_PINNED_IDS)
    set({
      pinnedIds: DEFAULT_PINNED_IDS,
      toastMessage: 'Reset sidebar dock to default setup',
    })
  },

  pinAll: () => {
    const allIds = ALL_FEATURES.map((f) => f.id)
    savePinnedIds(allIds)
    set({
      pinnedIds: allIds,
      toastMessage: 'Pinned all apps to sidebar dock',
    })
  },

  clearDock: () => {
    savePinnedIds([])
    set({
      pinnedIds: [],
      toastMessage: 'Cleaned all apps from sidebar dock',
    })
  },

  clearToast: () => set({ toastMessage: null }),
}))
