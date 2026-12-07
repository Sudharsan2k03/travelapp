import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUILTIN_TRIP_TYPES } from '../constants/tripTypes';
import { DEFAULT_EXPENSE_CATEGORIES } from '../constants/categories';
import { generateId } from '../utils/ids';

export const SCHEMA_VERSION = 3;

export const STORAGE_KEYS = {
  SCHEMA_VERSION: 'app_schema_version',
  TRIPS: 'trips',
  TRIP_TYPES: 'tripTypes',
  EXPENSE_CATEGORIES: 'expenseCategories',
  SETTINGS: 'settings',
  WEATHER_CACHE_PREFIX: 'weather_cache_',
};

export const DEFAULT_SETTINGS = {
  defaultTripTypeId: 'type_city',
  weatherUnits: 'metric',
  currency: 'INR',
};

const OLD_TYPE_NAME_MAP = {
  beach: 'Beach',
  hiking: 'Hiking',
  business: 'Business',
  city: 'City',
  winter: 'Winter',
  family: 'Family',
  other: 'Other',
};

const OLD_TYPE_ID_MAP = {
  beach: 'type_beach',
  hiking: 'type_hiking',
  business: 'type_business',
  city: 'type_city',
  winter: 'type_winter',
  family: 'type_family',
  other: 'type_other',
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
 * Normalizes a v2 trip object into the v3 Trip shape.
 * @param {any} trip
 * @returns {any}
 */
function convertV2TripToV3(trip) {
  const oldTypeKey = (trip?.tripType || 'other').toLowerCase();
  const tripTypeName = trip?.tripTypeName || OLD_TYPE_NAME_MAP[oldTypeKey] || 'Other';

  const destinations = Array.isArray(trip?.destinations)
    ? trip.destinations.map((dest, idx) => ({
        id: dest?.id || generateId('dest'),
        name: dest?.name || `Destination ${idx + 1}`,
        country: dest?.country || '',
        lat: dest?.lat ?? null,
        lon: dest?.lon ?? null,
        notes: dest?.notes || '',
        visitDate: dest?.visitDate || null,
        order: typeof dest?.order === 'number' ? dest.order : idx,
      }))
    : [];

  const packingItems = Array.isArray(trip?.packingItems)
    ? trip.packingItems.map((item) => ({
        id: item?.id || generateId('pack'),
        text: item?.text || item?.name || 'Item',
        category: item?.category || 'Misc',
        checked: Boolean(item?.checked),
        source: item?.source === 'auto' ? 'auto' : 'manual',
        ...(item?.sourceLabel ? { sourceLabel: item.sourceLabel } : {}),
      }))
    : [];

  const expenses = Array.isArray(trip?.expenses)
    ? trip.expenses.map((exp) => ({
        id: exp?.id || generateId('exp'),
        title: exp?.title || exp?.name || 'Expense',
        amount: Number(exp?.amount) || 0,
        category:
          typeof exp?.category === 'string' && exp.category.trim()
            ? exp.category.trim()
            : 'Other',
        date: exp?.date || new Date().toISOString(),
        note: exp?.note || '',
      }))
    : [];

  const rawBudget = trip?.budget;
  const budget =
    rawBudget === null || rawBudget === undefined || rawBudget === '' || Number(rawBudget) <= 0
      ? null
      : Number(rawBudget);

  const now = new Date().toISOString();
  return {
    id: trip?.id || generateId('trip'),
    name: trip?.name || 'Untitled Trip',
    tripTypeName,
    startDate: trip?.startDate || now,
    endDate: trip?.endDate || now,
    budget,
    destinations,
    packingItems,
    expenses,
    createdAt: trip?.createdAt || now,
    updatedAt: trip?.updatedAt || now,
  };
}

/**
 * Migrates v2 AsyncStorage data to v3 idempotently without losing user data.
 * @returns {Promise<{ migrated: boolean, corrupted: boolean, error?: string }>}
 */
export async function migrateToV3IfNeeded() {
  try {
    const versionRaw = await AsyncStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION);
    if (versionRaw !== null && Number(versionRaw) >= SCHEMA_VERSION) {
      return { migrated: false, corrupted: false };
    }

    const [tripsRaw, settingsRaw, typesRaw, catsRaw] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.TRIPS),
      AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
      AsyncStorage.getItem(STORAGE_KEYS.TRIP_TYPES),
      AsyncStorage.getItem(STORAGE_KEYS.EXPENSE_CATEGORIES),
    ]);

    const parsedTrips = safeJsonParse(tripsRaw, []);
    const parsedSettings = safeJsonParse(settingsRaw, {});
    const parsedTypes = safeJsonParse(typesRaw, null);
    const parsedCats = safeJsonParse(catsRaw, null);

    if (parsedTrips.corrupted) {
      return { migrated: false, corrupted: true };
    }

    const v3Trips = Array.isArray(parsedTrips.data)
      ? parsedTrips.data.map(convertV2TripToV3)
      : [];

    const oldSettings =
      parsedSettings.data && typeof parsedSettings.data === 'object' ? parsedSettings.data : {};
    const v3Settings = {
      defaultTripTypeId:
        oldSettings.defaultTripTypeId ||
        OLD_TYPE_ID_MAP[oldSettings.defaultTripType] ||
        DEFAULT_SETTINGS.defaultTripTypeId,
      weatherUnits: oldSettings.weatherUnits === 'imperial' ? 'imperial' : 'metric',
      currency: 'INR',
    };

    const v3TripTypes =
      Array.isArray(parsedTypes.data) && parsedTypes.data.length > 0
        ? parsedTypes.data
        : BUILTIN_TRIP_TYPES.map(({ id, name, builtinKey, packingTemplate }) => ({
            id,
            name,
            builtinKey,
            packingTemplate: [...packingTemplate],
          }));

    const v3ExpenseCategories =
      Array.isArray(parsedCats.data) && parsedCats.data.length > 0
        ? parsedCats.data
        : [...DEFAULT_EXPENSE_CATEGORIES];

    // Save all v3 data first before updating schema version
    await AsyncStorage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(v3Trips));
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(v3Settings));
    await AsyncStorage.setItem(STORAGE_KEYS.TRIP_TYPES, JSON.stringify(v3TripTypes));
    await AsyncStorage.setItem(
      STORAGE_KEYS.EXPENSE_CATEGORIES,
      JSON.stringify(v3ExpenseCategories)
    );
    await AsyncStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(SCHEMA_VERSION));

    return { migrated: true, corrupted: false };
  } catch (error) {
    return { migrated: false, corrupted: false, error: error?.message || 'Migration failed' };
  }
}

/**
 * Loads all v3 app state from AsyncStorage, running v2->v3 migration if needed.
 * @returns {Promise<{
 *   trips: Array,
 *   tripTypes: Array,
 *   expenseCategories: Array<string>,
 *   settings: typeof DEFAULT_SETTINGS,
 *   corrupted: boolean
 * }>}
 */
export async function loadAppState() {
  const migration = await migrateToV3IfNeeded();
  if (migration.corrupted) {
    return {
      trips: [],
      tripTypes: BUILTIN_TRIP_TYPES.map(({ id, name, builtinKey, packingTemplate }) => ({
        id,
        name,
        builtinKey,
        packingTemplate: [...packingTemplate],
      })),
      expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
      settings: { ...DEFAULT_SETTINGS },
      corrupted: true,
    };
  }

  const [tripsRaw, typesRaw, catsRaw, settingsRaw] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.TRIPS),
    AsyncStorage.getItem(STORAGE_KEYS.TRIP_TYPES),
    AsyncStorage.getItem(STORAGE_KEYS.EXPENSE_CATEGORIES),
    AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
  ]);

  const parsedTrips = safeJsonParse(tripsRaw, []);
  const parsedTypes = safeJsonParse(typesRaw, null);
  const parsedCats = safeJsonParse(catsRaw, null);
  const parsedSettings = safeJsonParse(settingsRaw, {});

  const corrupted =
    parsedTrips.corrupted || parsedTypes.corrupted || parsedCats.corrupted || parsedSettings.corrupted;

  const defaultTypes = BUILTIN_TRIP_TYPES.map(({ id, name, builtinKey, packingTemplate }) => ({
    id,
    name,
    builtinKey,
    packingTemplate: [...packingTemplate],
  }));

  return {
    trips: Array.isArray(parsedTrips.data) ? parsedTrips.data : [],
    tripTypes:
      Array.isArray(parsedTypes.data) && parsedTypes.data.length > 0
        ? parsedTypes.data
        : defaultTypes,
    expenseCategories:
      Array.isArray(parsedCats.data) && parsedCats.data.length > 0
        ? parsedCats.data
        : [...DEFAULT_EXPENSE_CATEGORIES],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsedSettings.data && typeof parsedSettings.data === 'object'
        ? parsedSettings.data
        : {}),
      currency: 'INR',
    },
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
 * Saves trip types array to AsyncStorage.
 * @param {Array} tripTypes
 * @returns {Promise<void>}
 */
export async function saveTripTypes(tripTypes) {
  await AsyncStorage.setItem(STORAGE_KEYS.TRIP_TYPES, JSON.stringify(tripTypes));
}

/**
 * Saves expense categories array to AsyncStorage.
 * @param {Array<string>} categories
 * @returns {Promise<void>}
 */
export async function saveExpenseCategories(categories) {
  await AsyncStorage.setItem(STORAGE_KEYS.EXPENSE_CATEGORIES, JSON.stringify(categories));
}

/**
 * Saves user settings to AsyncStorage.
 * @param {typeof DEFAULT_SETTINGS} settings
 * @returns {Promise<void>}
 */
export async function saveSettings(settings) {
  await AsyncStorage.setItem(
    STORAGE_KEYS.SETTINGS,
    JSON.stringify({ ...DEFAULT_SETTINGS, ...settings, currency: 'INR' })
  );
}

/**
 * Clears all app data and resets defaults at schema v3.
 * @returns {Promise<void>}
 */
export async function clearAllData() {
  const keys = await AsyncStorage.getAllKeys();
  const appKeys = keys.filter(
    (k) =>
      k === STORAGE_KEYS.TRIPS ||
      k === STORAGE_KEYS.TRIP_TYPES ||
      k === STORAGE_KEYS.EXPENSE_CATEGORIES ||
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
