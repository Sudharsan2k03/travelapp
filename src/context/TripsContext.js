import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert, LayoutAnimation, Platform, UIManager } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  clearAllData,
  DEFAULT_SETTINGS,
  loadSettings,
  loadTrips,
  saveSettings,
  saveTrips,
} from '../services/storage';
import { generatePackingList, mergeRegeneratedItems } from '../services/packingGenerator';
import { generateId } from '../utils/ids';
import { getTripDays, getTripStatus } from '../utils/format';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const TripsContext = createContext(null);

export function sortTrips(trips = []) {
  return [...trips].sort((a, b) => {
    const statusA = getTripStatus(a.startDate, a.endDate).status;
    const statusB = getTripStatus(b.startDate, b.endDate).status;
    const rank = { ongoing: 0, upcoming: 1, completed: 2 };
    if (rank[statusA] !== rank[statusB]) {
      return rank[statusA] - rank[statusB];
    }
    return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
  });
}

export function TripsProvider({ children }) {
  const [trips, setTrips] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [corrupted, setCorrupted] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [{ trips: loadedTrips, corrupted: isCorrupted }, loadedSettings] = await Promise.all([
        loadTrips(),
        loadSettings(),
      ]);
      const sorted = sortTrips(loadedTrips);
      setTrips(sorted);
      setSettings(loadedSettings);
      setCorrupted(isCorrupted);
      if (sorted.length > 0) {
        setSelectedTripId((prev) => (sorted.some((t) => t.id === prev) ? prev : sorted[0].id));
      } else {
        setSelectedTripId(null);
      }
    } catch (err) {
      Alert.alert('Storage Error', 'Unable to load saved trips.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const triggerHaptic = useCallback(
    (style = 'light') => {
      if (!settings.hapticsEnabled) return;
      if (style === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (style === 'medium') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    },
    [settings.hapticsEnabled]
  );

  const persistTrips = useCallback(async (nextTrips) => {
    const sorted = sortTrips(nextTrips);
    setTrips(sorted);
    try {
      await saveTrips(sorted);
    } catch {
      Alert.alert('Save Error', 'Could not save your changes to device storage.');
    }
  }, []);

  const addTrip = useCallback(
    async ({ name, tripType, startDate, endDate, budget = 0 }) => {
      const now = new Date().toISOString();
      const days = getTripDays(startDate, endDate);
      const { items } = generatePackingList({ tripType, days });

      const newTrip = {
        id: generateId('trip'),
        name: name.trim(),
        tripType,
        startDate,
        endDate,
        destinations: [],
        packingItems: items,
        expenses: [],
        budget: Number(budget) || 0,
        createdAt: now,
        updatedAt: now,
      };

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      await persistTrips([newTrip, ...trips]);
      setSelectedTripId(newTrip.id);
      triggerHaptic('success');
      return newTrip;
    },
    [trips, persistTrips, triggerHaptic]
  );

  const updateTrip = useCallback(
    async (tripId, updates) => {
      const next = trips.map((t) =>
        t.id === tripId ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
      );
      await persistTrips(next);
    },
    [trips, persistTrips]
  );

  const deleteTrip = useCallback(
    async (tripId) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      const next = trips.filter((t) => t.id !== tripId);
      await persistTrips(next);
      if (selectedTripId === tripId) {
        setSelectedTripId(next[0]?.id || null);
      }
      triggerHaptic('medium');
    },
    [trips, persistTrips, selectedTripId, triggerHaptic]
  );

  const duplicateTrip = useCallback(
    async (tripId) => {
      const source = trips.find((t) => t.id === tripId);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy = {
        ...source,
        id: generateId('trip'),
        name: `${source.name} (Copy)`,
        packingItems: source.packingItems.map((i) => ({ ...i, id: generateId('pack'), checked: false })),
        expenses: [],
        destinations: source.destinations.map((d) => ({ ...d, id: generateId('dest') })),
        createdAt: now,
        updatedAt: now,
      };
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      await persistTrips([copy, ...trips]);
      triggerHaptic('success');
      return copy;
    },
    [trips, persistTrips, triggerHaptic]
  );

  const mutateTrip = useCallback(
    async (tripId, mutator) => {
      const next = trips.map((t) => {
        if (t.id !== tripId) return t;
        return { ...mutator(t), updatedAt: new Date().toISOString() };
      });
      await persistTrips(next);
    },
    [trips, persistTrips]
  );

  // Packing actions
  const addPackItem = useCallback(
    async (tripId, { text, category = 'Misc' }) => {
      const item = {
        id: generateId('pack'),
        text: text.trim(),
        category,
        checked: false,
        source: 'manual',
      };
      await mutateTrip(tripId, (t) => ({
        ...t,
        packingItems: [...t.packingItems, item],
      }));
      triggerHaptic('light');
    },
    [mutateTrip, triggerHaptic]
  );

  const togglePackItem = useCallback(
    async (tripId, itemId) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        packingItems: t.packingItems.map((i) =>
          i.id === itemId ? { ...i, checked: !i.checked } : i
        ),
      }));
      triggerHaptic('light');
    },
    [mutateTrip, triggerHaptic]
  );

  const updatePackItem = useCallback(
    async (tripId, itemId, updates) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        packingItems: t.packingItems.map((i) => (i.id === itemId ? { ...i, ...updates } : i)),
      }));
    },
    [mutateTrip]
  );

  const deletePackItem = useCallback(
    async (tripId, itemId) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        packingItems: t.packingItems.filter((i) => i.id !== itemId),
      }));
    },
    [mutateTrip]
  );

  const regeneratePackItems = useCallback(
    async (tripId, weather = null) => {
      const trip = trips.find((t) => t.id === tripId);
      if (!trip) return { weatherAvailable: false };
      const days = getTripDays(trip.startDate, trip.endDate);
      const { items, weatherAvailable } = generatePackingList({
        tripType: trip.tripType,
        days,
        weather,
        destinations: trip.destinations,
      });
      await mutateTrip(tripId, (t) => ({
        ...t,
        packingItems: mergeRegeneratedItems(t.packingItems, items),
      }));
      triggerHaptic('success');
      return { weatherAvailable };
    },
    [trips, mutateTrip, triggerHaptic]
  );

  // Expense actions
  const addExpense = useCallback(
    async (tripId, { title, amount, category = 'Other', date, note = '' }) => {
      const expense = {
        id: generateId('exp'),
        title: title.trim(),
        amount: Number(amount),
        category,
        date: date || new Date().toISOString(),
        note: note.trim(),
      };
      await mutateTrip(tripId, (t) => ({
        ...t,
        expenses: [expense, ...t.expenses],
      }));
      triggerHaptic('success');
    },
    [mutateTrip, triggerHaptic]
  );

  const updateExpense = useCallback(
    async (tripId, expenseId, updates) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        expenses: t.expenses.map((e) => (e.id === expenseId ? { ...e, ...updates } : e)),
      }));
    },
    [mutateTrip]
  );

  const deleteExpense = useCallback(
    async (tripId, expenseId) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        expenses: t.expenses.filter((e) => e.id !== expenseId),
      }));
      triggerHaptic('medium');
    },
    [mutateTrip, triggerHaptic]
  );

  // Destination actions
  const addDestination = useCallback(
    async (tripId, dest) => {
      await mutateTrip(tripId, (t) => {
        const nextOrder = t.destinations.length;
        const newDest = {
          id: generateId('dest'),
          name: dest.name.trim(),
          lat: dest.lat ?? null,
          lon: dest.lon ?? null,
          country: dest.country || '',
          notes: dest.notes || '',
          order: nextOrder,
          visitDate: dest.visitDate || null,
        };
        return { ...t, destinations: [...t.destinations, newDest] };
      });
      triggerHaptic('success');
    },
    [mutateTrip, triggerHaptic]
  );

  const updateDestination = useCallback(
    async (tripId, destId, updates) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        destinations: t.destinations.map((d) => (d.id === destId ? { ...d, ...updates } : d)),
      }));
    },
    [mutateTrip]
  );

  const deleteDestination = useCallback(
    async (tripId, destId) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        destinations: t.destinations
          .filter((d) => d.id !== destId)
          .map((d, idx) => ({ ...d, order: idx })),
      }));
    },
    [mutateTrip]
  );

  const moveDestination = useCallback(
    async (tripId, destId, direction) => {
      await mutateTrip(tripId, (t) => {
        const list = [...t.destinations].sort((a, b) => a.order - b.order);
        const index = list.findIndex((d) => d.id === destId);
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (index < 0 || targetIndex < 0 || targetIndex >= list.length) return t;
        [list[index], list[targetIndex]] = [list[targetIndex], list[index]];
        return {
          ...t,
          destinations: list.map((d, idx) => ({ ...d, order: idx })),
        };
      });
      triggerHaptic('light');
    },
    [mutateTrip, triggerHaptic]
  );

  // Settings & Backup
  const updateSettings = useCallback(
    async (updates) => {
      const next = { ...settings, ...updates };
      setSettings(next);
      try {
        await saveSettings(next);
      } catch {
        Alert.alert('Save Error', 'Could not save settings.');
      }
    },
    [settings]
  );

  const restoreBackup = useCallback(
    async ({ trips: importedTrips, settings: importedSettings }) => {
      await persistTrips(importedTrips);
      if (importedSettings) {
        const merged = { ...DEFAULT_SETTINGS, ...importedSettings };
        setSettings(merged);
        await saveSettings(merged);
      }
      setSelectedTripId(importedTrips[0]?.id || null);
      triggerHaptic('success');
    },
    [persistTrips, triggerHaptic]
  );

  const resetAllData = useCallback(async () => {
    try {
      await clearAllData();
      setTrips([]);
      setSettings(DEFAULT_SETTINGS);
      setCorrupted(false);
      setSelectedTripId(null);
      triggerHaptic('medium');
    } catch {
      Alert.alert('Error', 'Failed to clear app data.');
    }
  }, [triggerHaptic]);

  const value = useMemo(
    () => ({
      trips,
      settings,
      loading,
      corrupted,
      selectedTripId,
      setSelectedTripId,
      reload,
      triggerHaptic,
      addTrip,
      updateTrip,
      deleteTrip,
      duplicateTrip,
      addPackItem,
      togglePackItem,
      updatePackItem,
      deletePackItem,
      regeneratePackItems,
      addExpense,
      updateExpense,
      deleteExpense,
      addDestination,
      updateDestination,
      deleteDestination,
      moveDestination,
      updateSettings,
      restoreBackup,
      resetAllData,
    }),
    [
      trips,
      settings,
      loading,
      corrupted,
      selectedTripId,
      reload,
      triggerHaptic,
      addTrip,
      updateTrip,
      deleteTrip,
      duplicateTrip,
      addPackItem,
      togglePackItem,
      updatePackItem,
      deletePackItem,
      regeneratePackItems,
      addExpense,
      updateExpense,
      deleteExpense,
      addDestination,
      updateDestination,
      deleteDestination,
      moveDestination,
      updateSettings,
      restoreBackup,
      resetAllData,
    ]
  );

  return <TripsContext.Provider value={value}>{children}</TripsContext.Provider>;
}

export function useTrips() {
  const ctx = useContext(TripsContext);
  if (!ctx) {
    throw new Error('useTrips must be used within a TripsProvider');
  }
  return ctx;
}
