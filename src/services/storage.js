import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateId } from '../utils/ids';

export const SCHEMA_VERSION = 2;

export const STORAGE_KEYS = {
  SCHEMA_VERSION: 'app_schema_version',
  TRIPS: 'trips',
  SETTINGS: 'settings',
  WEATHER_CACHE_PREFIX: 'weather_cache_',
};

export const LEGACY_KEYS = [
  'packingList',
  'expenses',
  'budget',
  'total',
  'destinations',
];

export const DEFAULT_SETTINGS = {
  theme: 'system',
  defaultTripType: 'city',
  currency: 'INR',
  weatherUnits: 'metric',
  hapticsEnabled: false,
};

/**
 * Safely parses JSON with a fallback value.
 * @template T
 * @param {string | null} raw
 * @param {T} fallback
 * @returns {{ data: T, corrupted: boolean }}
 */
export function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined) {
    return { data: fallback, corrupted: false };
  }
  try {
    const parsed = JSON.parse(raw);
    return { data: parsed, corrupted: false };
  } catch {
    return { data: fallback, corrupted: true };
  }
}

/**
 * Migrates legacy global AsyncStorage keys into a v2 Trip named "My First Trip".
 * Idempotent: if already at schema v2 or no legacy keys exist, does nothing.
 * @returns {Promise<{ migrated: boolean, error?: string }>}
 */
export async function migrateLegacyDataIfNeeded() {
  try {
    const versionRaw = await AsyncStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION);
    if (versionRaw !== null && Number(versionRaw) >= SCHEMA_VERSION) {
      return { migrated: false };
    }

    const legacyEntries = await AsyncStorage.multiGet(LEGACY_KEYS);
    const legacyMap = Object.fromEntries(legacyEntries);
    const hasLegacyData = LEGACY_KEYS.some((k) => legacyMap[k] !== null);

    if (hasLegacyData) {
      const { data: oldPacking } = safeJsonParse(legacyMap.packingList, []);
      const { data: oldExpenses } = safeJsonParse(legacyMap.expenses, []);
      const { data: oldBudget } = safeJsonParse(legacyMap.budget, 0);
      const { data: oldDestinations } = safeJsonParse(legacyMap.destinations, []);

      const now = new Date().toISOString();
      const weekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const packingItems = Array.isArray(oldPacking)
        ? oldPacking.map((item) => ({
            id: generateId('pack'),
            text: typeof item === 'string' ? item : item?.text || item?.name || 'Item',
            category: item?.category || 'Misc',
            checked: Boolean(item?.checked),
            source: 'manual',
          }))
        : [];

      const expenses = Array.isArray(oldExpenses)
        ? oldExpenses.map((exp) => ({
            id: generateId('exp'),
            title: exp?.title || exp?.name || 'Expense',
            amount: Number(exp?.amount) || 0,
            category: exp?.category || 'Other',
            date: exp?.date || now,
            note: exp?.note || '',
          }))
        : [];

      const destinations = Array.isArray(oldDestinations)
        ? oldDestinations.map((dest, idx) => ({
            id: generateId('dest'),
            name: typeof dest === 'string' ? dest : dest?.name || `Destination ${idx + 1}`,
            lat: dest?.lat ?? null,
            lon: dest?.lon ?? null,
            country: dest?.country || '',
            notes: dest?.notes || '',
            order: idx,
            visitDate: dest?.visitDate || null,
          }))
        : [];

      const existingTripsRaw = await AsyncStorage.getItem(STORAGE_KEYS.TRIPS);
      const { data: existingTrips } = safeJsonParse(existingTripsRaw, []);

      const migratedTrip = {
        id: generateId('trip'),
        name: 'My First Trip',
        tripType: 'other',
        startDate: now,
        endDate: weekLater,
        destinations,
        packingItems,
        expenses,
        budget: Number(oldBudget) || 0,
        createdAt: now,
        updatedAt: now,
      };

      const nextTrips = Array.isArray(existingTrips)
        ? [migratedTrip, ...existingTrips]
        : [migratedTrip];

      await AsyncStorage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(nextTrips));
      await AsyncStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(SCHEMA_VERSION));
      await AsyncStorage.multiRemove(LEGACY_KEYS);
      return { migrated: true };
    }

    await AsyncStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(SCHEMA_VERSION));
    return { migrated: false };
  } catch (error) {
    return { migrated: false, error: error?.message || 'Migration failed' };
  }
}

/**
 * Loads trips from AsyncStorage, running migration if needed.
 * @returns {Promise<{ trips: Array, corrupted: boolean }>}
 */
export async function loadTrips() {
  await migrateLegacyDataIfNeeded();
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.TRIPS);
  const { data, corrupted } = safeJsonParse(raw, []);
  return {
    trips: Array.isArray(data) ? data : [],
    corrupted,
  };
}

/**
 * Saves trips array to AsyncStorage.
 * @param {Array} trips
 * @returns {Promise<void>}
 */
export async function saveTrips(trips) {
  await AsyncStorage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(trips));
}

/**
 * Loads user settings from AsyncStorage.
 * @returns {Promise<typeof DEFAULT_SETTINGS>}
 */
export async function loadSettings() {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
  const { data } = safeJsonParse(raw, {});
  return { ...DEFAULT_SETTINGS, ...(data && typeof data === 'object' ? data : {}) };
}

/**
 * Saves user settings to AsyncStorage.
 * @param {typeof DEFAULT_SETTINGS} settings
 * @returns {Promise<void>}
 */
export async function saveSettings(settings) {
  await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

/**
 * Clears all app data and resets schema version.
 * @returns {Promise<void>}
 */
export async function clearAllData() {
  const keys = await AsyncStorage.getAllKeys();
  const appKeys = keys.filter(
    (k) =>
      k === STORAGE_KEYS.TRIPS ||
      k === STORAGE_KEYS.SETTINGS ||
      k === STORAGE_KEYS.SCHEMA_VERSION ||
      k.startsWith(STORAGE_KEYS.WEATHER_CACHE_PREFIX)
  );
  if (appKeys.length > 0) {
    await AsyncStorage.multiRemove(appKeys);
  }
  await AsyncStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(SCHEMA_VERSION));
}

/**
 * Reads cached weather data for a location key.
 * @param {string} cacheKey
 * @returns {Promise<any | null>}
 */
export async function getWeatherCache(cacheKey) {
  try {
    const raw = await AsyncStorage.getItem(`${STORAGE_KEYS.WEATHER_CACHE_PREFIX}${cacheKey}`);
    const { data } = safeJsonParse(raw, null);
    return data;
  } catch {
    return null;
  }
}

/**
 * Writes weather data to AsyncStorage cache.
 * @param {string} cacheKey
 * @param {any} payload
 * @returns {Promise<void>}
 */
export async function setWeatherCache(cacheKey, payload) {
  try {
    await AsyncStorage.setItem(
      `${STORAGE_KEYS.WEATHER_CACHE_PREFIX}${cacheKey}`,
      JSON.stringify(payload)
    );
  } catch {
    // Non-fatal cache write failure
  }
}
