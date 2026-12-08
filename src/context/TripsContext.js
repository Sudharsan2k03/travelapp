import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert, LayoutAnimation } from 'react-native';
import {
  clearAllData,
  DEFAULT_SETTINGS,
  loadAppState,
  saveExpenseCategories,
  saveSettings,
  saveTrips,
  saveTripTypes,
} from '../services/storage';
import { generatePackingList, reconcilePackingItems } from '../services/packingGenerator';
import { fetchWeatherForLocation } from '../services/weather';
import { BUILTIN_TRIP_TYPES } from '../constants/tripTypes';
import { DEFAULT_EXPENSE_CATEGORIES } from '../constants/categories';
import { generateId } from '../utils/ids';
import { getTripDays, getTripStatus } from '../utils/format';

const TripsContext = createContext(null);

export function sortTrips(trips = []) {
  return [...trips].sort((a, b) => {
    const statusA = getTripStatus(a.startDate, a.endDate).status;
    const statusB = getTripStatus(b.startDate, b.endDate).status;
    const rank = { upcoming: 0, ongoing: 1, completed: 2 };
    if (rank[statusA] !== rank[statusB]) {
      return rank[statusA] - rank[statusB];
    }
    return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
  });
}

async function fetchForecastsMap(destinations = []) {
  const forecasts = {};
  const valid = destinations.filter(
    (d) => d.lat !== null && d.lat !== undefined && d.lon !== null && d.lon !== undefined
  );
  await Promise.all(
    valid.map(async (dest) => {
      try {
        const res = await fetchWeatherForLocation({ lat: dest.lat, lon: dest.lon, name: dest.name });
        if (res?.daily?.length) {
          forecasts[dest.id] = res;
        }
      } catch {
        // Silent fallback when weather is unavailable
      }
    })
  );
  return forecasts;
}

export function TripsProvider({ children }) {
  const [trips, setTrips] = useState([]);
  const [tripTypes, setTripTypes] = useState(BUILTIN_TRIP_TYPES);
  const tripTypesRef = React.useRef(tripTypes);
  tripTypesRef.current = tripTypes;
  const [expenseCategories, setExpenseCategories] = useState(DEFAULT_EXPENSE_CATEGORIES);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [corrupted, setCorrupted] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState(null);

  const persistTrips = useCallback(async (nextTrips) => {
    const sorted = sortTrips(nextTrips);
    setTrips(sorted);
    try {
      await saveTrips(sorted);
    } catch {
      Alert.alert('Save Error', 'Could not save your changes to device storage.');
    }
    return sorted;
  }, []);

  const mutateTrip = useCallback(async (tripId, mutator) => {
    let updated = [];
    setTrips((prev) => {
      updated = sortTrips(
        prev.map((t) =>
          t.id === tripId ? { ...mutator(t), updatedAt: new Date().toISOString() } : t
        )
      );
      return updated;
    });
    try {
      await saveTrips(updated);
    } catch {
      Alert.alert('Save Error', 'Could not save your changes.');
    }
  }, []);

  const syncTripWeatherPacking = useCallback(
    async (trip, loadedTypes = tripTypesRef.current) => {
      if (!trip?.destinations?.length) return;
      const forecasts = await fetchForecastsMap(trip.destinations);
      if (Object.keys(forecasts).length === 0) return;

      const typeObj =
        loadedTypes.find((tt) => tt.name === trip.tripTypeName) || trip.tripTypeName;
      const days = getTripDays(trip.startDate, trip.endDate);
      const generated = generatePackingList({
        tripType: typeObj,
        days,
        destinations: trip.destinations,
        forecasts,
      });
      const reconciled = reconcilePackingItems(trip.packingItems, generated);
      if (reconciled.length !== trip.packingItems.length) {
        await mutateTrip(trip.id, (t) => ({
          ...t,
          packingItems: reconcilePackingItems(t.packingItems, generated),
        }));
      }
    },
    [mutateTrip]
  );

  const syncWeatherPackingForTrips = useCallback(
    async (loadedTrips, loadedTypes) => {
      const activeTrips = loadedTrips.filter((t) => {
        const s = getTripStatus(t.startDate, t.endDate).status;
        return s !== 'completed' && t.destinations?.length > 0;
      });
      if (activeTrips.length === 0) return;
      await Promise.all(activeTrips.map((trip) => syncTripWeatherPacking(trip, loadedTypes)));
    },
    [syncTripWeatherPacking]
  );

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const state = await loadAppState();
      const sorted = sortTrips(state.trips);
      setTrips(sorted);
      setTripTypes(state.tripTypes);
      setExpenseCategories(state.expenseCategories);
      setSettings(state.settings);
      setCorrupted(state.corrupted);

      if (sorted.length > 0) {
        const nextUpcoming = sorted.find(
          (t) => getTripStatus(t.startDate, t.endDate).status === 'upcoming'
        );
        setSelectedTripId((prev) =>
          sorted.some((t) => t.id === prev) ? prev : (nextUpcoming || sorted[0]).id
        );
      } else {
        setSelectedTripId(null);
      }

      syncWeatherPackingForTrips(sorted, state.tripTypes);
    } catch {
      Alert.alert('Storage Error', 'Unable to load saved trips.');
    } finally {
      setLoading(false);
    }
  }, [syncWeatherPackingForTrips]);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addTrip = useCallback(
    async ({
      name,
      tripTypeId,
      tripTypeName,
      startDate,
      endDate,
      budget = null,
      initialDestination = null,
    }) => {
      const now = new Date().toISOString();
      const days = getTripDays(startDate, endDate);
      const resolvedType =
        tripTypes.find((t) => t.id === tripTypeId) ||
        tripTypes.find((t) => t.name === tripTypeName) ||
        tripTypes.find((t) => t.builtinKey === 'other') ||
        tripTypes[0];

      const destinations = initialDestination
        ? [
            {
              id: generateId('dest'),
              name: initialDestination.name.trim(),
              country: initialDestination.country || '',
              lat: initialDestination.lat ?? null,
              lon: initialDestination.lon ?? null,
              notes: initialDestination.notes || '',
              visitDate: initialDestination.visitDate || null,
              order: 0,
            },
          ]
        : [];

      const items = generatePackingList({
        tripType: resolvedType,
        days,
        destinations,
        forecasts: {},
      });

      const numericBudget =
        budget !== null && budget !== undefined && budget !== '' && Number(budget) > 0
          ? Number(budget)
          : null;

      const newTrip = {
        id: generateId('trip'),
        name: name.trim(),
        tripTypeName: resolvedType?.name || 'Other',
        startDate,
        endDate,
        budget: numericBudget,
        destinations,
        packingItems: items,
        expenses: [],
        createdAt: now,
        updatedAt: now,
      };

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      await persistTrips([newTrip, ...trips]);
      setSelectedTripId(newTrip.id);

      if (destinations.length > 0) {
        syncTripWeatherPacking(newTrip, tripTypes);
      }

      return newTrip;
    },
    [trips, tripTypes, persistTrips, syncTripWeatherPacking]
  );

  const updateTrip = useCallback(
    async (tripId, updates) => {
      const existing = trips.find((t) => t.id === tripId);
      if (!existing) return;

      const merged = { ...existing, ...updates };
      const datesChanged =
        updates.startDate !== undefined && updates.startDate !== existing.startDate ||
        updates.endDate !== undefined && updates.endDate !== existing.endDate;
      const typeChanged =
        updates.tripTypeName !== undefined && updates.tripTypeName !== existing.tripTypeName;

      if (datesChanged || typeChanged) {
        const typeObj =
          tripTypes.find((tt) => tt.name === merged.tripTypeName) || merged.tripTypeName;
        const days = getTripDays(merged.startDate, merged.endDate);
        const generated = generatePackingList({
          tripType: typeObj,
          days,
          destinations: merged.destinations,
          forecasts: {},
        });
        await mutateTrip(tripId, (t) => ({
          ...t,
          ...updates,
          packingItems: reconcilePackingItems(t.packingItems, generated),
        }));
        syncTripWeatherPacking({ ...merged, packingItems: reconcilePackingItems(merged.packingItems, generated) }, tripTypes);
      } else {
        await mutateTrip(tripId, (t) => ({ ...t, ...updates }));
      }
    },
    [trips, tripTypes, mutateTrip, syncTripWeatherPacking]
  );

  const deleteTrip = useCallback(
    async (tripId) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      const next = await persistTrips(trips.filter((t) => t.id !== tripId));
      if (selectedTripId === tripId) {
        setSelectedTripId(next[0]?.id || null);
      }
    },
    [trips, persistTrips, selectedTripId]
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
        packingItems: source.packingItems.map((i) => ({
          ...i,
          id: generateId('pack'),
          checked: false,
        })),
        expenses: [],
        destinations: source.destinations.map((d) => ({ ...d, id: generateId('dest') })),
        createdAt: now,
        updatedAt: now,
      };
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      await persistTrips([copy, ...trips]);
      return copy;
    },
    [trips, persistTrips]
  );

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
    },
    [mutateTrip]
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

  const togglePackItem = useCallback(
    async (tripId, itemId) => {
      await mutateTrip(tripId, (t) => ({
        ...t,
        packingItems: t.packingItems.map((i) =>
          i.id === itemId ? { ...i, checked: !i.checked } : i
        ),
      }));
    },
    [mutateTrip]
  );

  const addExpense = useCallback(
    async (tripId, { title, amount, category = 'Other', date, note = '' }) => {
      const expense = {
        id: generateId('exp'),
        title: title.trim(),
        amount: Number(amount),
        category: category || 'Other',
        date: date || new Date().toISOString(),
        note: (note || '').trim(),
      };
      await mutateTrip(tripId, (t) => ({
        ...t,
        expenses: [expense, ...t.expenses],
      }));
    },
    [mutateTrip]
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
    },
    [mutateTrip]
  );

  const addDestination = useCallback(
    async (tripId, dest) => {
      const trip = trips.find((t) => t.id === tripId);
      if (!trip) return { added: false, reason: 'Trip not found' };

      const normalized = (dest.name || '').trim().toLowerCase();
      const duplicate = trip.destinations.some(
        (d) => d.name.trim().toLowerCase() === normalized
      );
      if (duplicate) {
        return { added: false, reason: 'This destination is already in the trip.' };
      }

      const newDest = {
        id: generateId('dest'),
        name: dest.name.trim(),
        country: dest.country || '',
        lat: dest.lat ?? null,
        lon: dest.lon ?? null,
        notes: dest.notes || '',
        visitDate: dest.visitDate || null,
        order: trip.destinations.length,
      };

      const nextDests = [...trip.destinations, newDest];
      const days = getTripDays(trip.startDate, trip.endDate);
      const typeObj =
        tripTypes.find((tt) => tt.name === trip.tripTypeName) || trip.tripTypeName;

      const generated = generatePackingList({
        tripType: typeObj,
        days,
        destinations: nextDests,
        forecasts: {},
      });

      await mutateTrip(tripId, (t) => ({
        ...t,
        destinations: [...t.destinations, newDest],
        packingItems: reconcilePackingItems(t.packingItems, generated),
      }));

      syncTripWeatherPacking({ ...trip, destinations: nextDests }, tripTypes);

      return { added: true, destination: newDest };
    },
    [trips, tripTypes, mutateTrip, syncTripWeatherPacking]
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
      const trip = trips.find((t) => t.id === tripId);
      if (!trip) return;

      const nextDests = trip.destinations
        .filter((d) => d.id !== destId)
        .map((d, idx) => ({ ...d, order: idx }));
      const days = getTripDays(trip.startDate, trip.endDate);
      const typeObj =
        tripTypes.find((tt) => tt.name === trip.tripTypeName) || trip.tripTypeName;

      const generated = generatePackingList({
        tripType: typeObj,
        days,
        destinations: nextDests,
        forecasts: {},
      });

      await mutateTrip(tripId, (t) => ({
        ...t,
        destinations: nextDests,
        packingItems: reconcilePackingItems(t.packingItems, generated),
      }));

      syncTripWeatherPacking({ ...trip, destinations: nextDests }, tripTypes);
    },
    [trips, tripTypes, mutateTrip, syncTripWeatherPacking]
  );

  const reorderDestinations = useCallback(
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
    },
    [mutateTrip]
  );

  const addTripType = useCallback(
    async ({ name, packingTemplate = [] }) => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const newType = {
        id: generateId('type'),
        name: trimmed,
        packingTemplate: packingTemplate.map((s) => s.trim()).filter(Boolean),
      };
      const next = [...tripTypes, newType];
      setTripTypes(next);
      await saveTripTypes(next);
      return newType;
    },
    [tripTypes]
  );

  const updateTripType = useCallback(
    async (typeId, updates) => {
      const prevType = tripTypes.find((t) => t.id === typeId);
      const next = tripTypes.map((t) =>
        t.id === typeId
          ? {
              ...t,
              ...updates,
              name: updates.name !== undefined ? updates.name.trim() : t.name,
              packingTemplate:
                updates.packingTemplate !== undefined
                  ? updates.packingTemplate.map((s) => s.trim()).filter(Boolean)
                  : t.packingTemplate,
            }
          : t
      );
      setTripTypes(next);
      await saveTripTypes(next);

      const updatedType = next.find((t) => t.id === typeId);
      if (prevType && updatedType) {
        const affected = trips.filter((t) => t.tripTypeName === prevType.name);
        for (const trip of affected) {
          const days = getTripDays(trip.startDate, trip.endDate);
          const generated = generatePackingList({
            tripType: updatedType,
            days,
            destinations: trip.destinations,
            forecasts: {},
          });
          await mutateTrip(trip.id, (t) => ({
            ...t,
            tripTypeName: updatedType.name,
            packingItems: reconcilePackingItems(t.packingItems, generated),
          }));
        }
      }
    },
    [tripTypes, trips, mutateTrip]
  );

  const deleteTripType = useCallback(
    async (typeId) => {
      const target = tripTypes.find((t) => t.id === typeId);
      if (!target || target.builtinKey === 'other' || target.name === 'Other') {
        return false;
      }
      const next = tripTypes.filter((t) => t.id !== typeId);
      setTripTypes(next);
      await saveTripTypes(next);

      if (settings.defaultTripTypeId === typeId) {
        const fallback = next.find((t) => t.builtinKey === 'other') || next[0];
        if (fallback) {
          const nextSettings = { ...settings, defaultTripTypeId: fallback.id };
          setSettings(nextSettings);
          await saveSettings(nextSettings);
        }
      }
      return true;
    },
    [tripTypes, settings]
  );

  const restoreDefaultTripTypes = useCallback(async () => {
    const defaults = BUILTIN_TRIP_TYPES.map(({ id, name, builtinKey, packingTemplate }) => ({
      id,
      name,
      builtinKey,
      packingTemplate: [...packingTemplate],
    }));
    const customOnly = tripTypes.filter((t) => !t.builtinKey);
    const next = [...defaults, ...customOnly];
    setTripTypes(next);
    await saveTripTypes(next);
  }, [tripTypes]);

  const addExpenseCategory = useCallback(
    async (name) => {
      const trimmed = (name || '').trim();
      if (!trimmed) return false;
      if (expenseCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        return false;
      }
      const next = [...expenseCategories, trimmed];
      setExpenseCategories(next);
      await saveExpenseCategories(next);
      return true;
    },
    [expenseCategories]
  );

  const renameExpenseCategory = useCallback(
    async (oldName, newName) => {
      const trimmed = (newName || '').trim();
      if (!trimmed || oldName === 'Other') return false;
      if (
        trimmed.toLowerCase() !== oldName.toLowerCase() &&
        expenseCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())
      ) {
        return false;
      }
      const nextCats = expenseCategories.map((c) => (c === oldName ? trimmed : c));
      setExpenseCategories(nextCats);
      await saveExpenseCategories(nextCats);

      const updatedTrips = trips.map((trip) => ({
        ...trip,
        expenses: (trip.expenses || []).map((e) =>
          e.category === oldName ? { ...e, category: trimmed } : e
        ),
      }));
      await persistTrips(updatedTrips);
      return true;
    },
    [expenseCategories, trips, persistTrips]
  );

  const deleteExpenseCategory = useCallback(
    async (categoryName) => {
      if (categoryName === 'Other') return false;
      const nextCats = expenseCategories.filter((c) => c !== categoryName);
      setExpenseCategories(nextCats);
      await saveExpenseCategories(nextCats);

      const updatedTrips = trips.map((trip) => ({
        ...trip,
        expenses: (trip.expenses || []).map((e) =>
          e.category === categoryName ? { ...e, category: 'Other' } : e
        ),
      }));
      await persistTrips(updatedTrips);
      return true;
    },
    [expenseCategories, trips, persistTrips]
  );

  const updateSettings = useCallback(
    async (updates) => {
      const next = { ...settings, ...updates, currency: 'INR' };
      setSettings(next);
      try {
        await saveSettings(next);
      } catch {
        Alert.alert('Save Error', 'Could not save settings.');
      }
    },
    [settings]
  );

  const resetAllData = useCallback(async () => {
    try {
      await clearAllData();
      const defaults = BUILTIN_TRIP_TYPES.map(({ id, name, builtinKey, packingTemplate }) => ({
        id,
        name,
        builtinKey,
        packingTemplate: [...packingTemplate],
      }));
      setTrips([]);
      setTripTypes(defaults);
      setExpenseCategories([...DEFAULT_EXPENSE_CATEGORIES]);
      setSettings(DEFAULT_SETTINGS);
      setCorrupted(false);
      setSelectedTripId(null);
    } catch {
      Alert.alert('Error', 'Failed to clear app data.');
    }
  }, []);

  const value = useMemo(
    () => ({
      trips,
      tripTypes,
      expenseCategories,
      settings,
      loading,
      corrupted,
      selectedTripId,
      setSelectedTripId,
      reload,
      syncTripWeatherPacking,
      addTrip,
      updateTrip,
      deleteTrip,
      duplicateTrip,
      addExpense,
      updateExpense,
      deleteExpense,
      addPackItem,
      updatePackItem,
      deletePackItem,
      togglePackItem,
      addDestination,
      updateDestination,
      deleteDestination,
      reorderDestinations,
      addTripType,
      updateTripType,
      deleteTripType,
      restoreDefaultTripTypes,
      addExpenseCategory,
      renameExpenseCategory,
      deleteExpenseCategory,
      updateSettings,
      resetAllData,
    }),
    [
      trips,
      tripTypes,
      expenseCategories,
      settings,
      loading,
      corrupted,
      selectedTripId,
      reload,
      syncTripWeatherPacking,
      addTrip,
      updateTrip,
      deleteTrip,
      duplicateTrip,
      addExpense,
      updateExpense,
      deleteExpense,
      addPackItem,
      updatePackItem,
      deletePackItem,
      togglePackItem,
      addDestination,
      updateDestination,
      deleteDestination,
      reorderDestinations,
      addTripType,
      updateTripType,
      deleteTripType,
      restoreDefaultTripTypes,
      addExpenseCategory,
      renameExpenseCategory,
      deleteExpenseCategory,
      updateSettings,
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
