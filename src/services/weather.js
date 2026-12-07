import { getWeatherCache, setWeatherCache } from './storage';

const BASE_URL = 'https://api.openweathermap.org/data/2.5';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const REQUEST_TIMEOUT_MS = 10000; // 10 seconds

const memoryCache = new Map();

/**
 * Returns the OpenWeatherMap API key from environment variables.
 * @returns {string}
 */
export function getOpenWeatherApiKey() {
  const key = process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;
  if (!key || key === 'your_key_here') return '';
  return key.trim();
}

/**
 * Fetch helper with AbortController 10s timeout.
 * @param {string} url
 * @returns {Promise<Response>}
 */
export async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Aggregates OpenWeatherMap 3-hour forecast list into daily summaries.
 * @param {Array} list
 * @returns {Array<{
 *   date: string,
 *   minTemp: number,
 *   maxTemp: number,
 *   avgTemp: number,
 *   rainProb: number,
 *   condition: string,
 *   icon: string
 * }>}
 */
export function aggregateDailyForecast(list = []) {
  if (!Array.isArray(list) || list.length === 0) return [];

  const byDate = new Map();
  for (const entry of list) {
    const dtTxt = entry?.dt_txt;
    const dateKey = dtTxt ? dtTxt.split(' ')[0] : new Date(entry.dt * 1000).toISOString().split('T')[0];
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, []);
    }
    byDate.get(dateKey).push(entry);
  }

  const daily = [];
  for (const [date, entries] of byDate.entries()) {
    const temps = entries.map((e) => e.main?.temp).filter((t) => typeof t === 'number');
    const mins = entries.map((e) => e.main?.temp_min ?? e.main?.temp).filter((t) => typeof t === 'number');
    const maxs = entries.map((e) => e.main?.temp_max ?? e.main?.temp).filter((t) => typeof t === 'number');
    const pops = entries.map((e) => (typeof e.pop === 'number' ? e.pop * 100 : 0));

    const minTemp = mins.length ? Math.min(...mins) : 0;
    const maxTemp = maxs.length ? Math.max(...maxs) : 0;
    const avgTemp = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : 0;
    const rainProb = pops.length ? Math.round(Math.max(...pops)) : 0;

    // Pick midday entry for representative condition/icon
    const midEntry = entries[Math.floor(entries.length / 2)] || entries[0];
    const weatherObj = midEntry?.weather?.[0] || {};

    daily.push({
      date,
      minTemp: Math.round(minTemp * 10) / 10,
      maxTemp: Math.round(maxTemp * 10) / 10,
      avgTemp: Math.round(avgTemp * 10) / 10,
      rainProb,
      condition: weatherObj.main || 'Clear',
      description: weatherObj.description || '',
      icon: weatherObj.icon || '01d',
    });
  }

  return daily.slice(0, 5);
}

/**
 * Fetches current weather and 5-day forecast for coordinates (metric).
 * Uses 30-min in-memory + AsyncStorage cache. Falls back to stale cache when offline.
 * @param {{ lat: number, lon: number, name?: string, forceRefresh?: boolean }} params
 * @returns {Promise<{
 *   current: any,
 *   daily: Array,
 *   fetchedAt: number,
 *   isCached: boolean,
 *   error?: string
 * }>}
 */
export async function fetchWeatherForLocation({ lat, lon, name = '', forceRefresh = false }) {
  const apiKey = getOpenWeatherApiKey();
  if (!apiKey) {
    return {
      current: null,
      daily: [],
      fetchedAt: null,
      isCached: false,
      error: 'MISSING_API_KEY',
    };
  }

  if (lat === null || lat === undefined || lon === null || lon === undefined) {
    return {
      current: null,
      daily: [],
      fetchedAt: null,
      isCached: false,
      error: 'City not found, try "City, Country"',
    };
  }

  const cacheKey = `${Number(lat).toFixed(2)}_${Number(lon).toFixed(2)}`;
  const now = Date.now();

  if (!forceRefresh) {
    const mem = memoryCache.get(cacheKey);
    if (mem && now - mem.fetchedAt < CACHE_TTL_MS) {
      return { ...mem, isCached: false };
    }
    const disk = await getWeatherCache(cacheKey);
    if (disk && now - disk.fetchedAt < CACHE_TTL_MS) {
      memoryCache.set(cacheKey, disk);
      return { ...disk, isCached: false };
    }
  }

  try {
    const currentUrl = `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;
    const forecastUrl = `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;

    const [currentRes, forecastRes] = await Promise.all([
      fetchWithTimeout(currentUrl),
      fetchWithTimeout(forecastUrl),
    ]);

    if (currentRes.status === 401 || forecastRes.status === 401) {
      throw new Error('Invalid OpenWeatherMap API key. Please check your .env configuration.');
    }
    if (currentRes.status === 429 || forecastRes.status === 429) {
      throw new Error('Weather API rate limit reached. Please try again later.');
    }
    if (!currentRes.ok || !forecastRes.ok) {
      throw new Error(`Weather service error (${currentRes.status}/${forecastRes.status}).`);
    }

    const currentJson = await currentRes.json();
    const forecastJson = await forecastRes.json();

    const payload = {
      locationName: name || currentJson.name || '',
      current: {
        temp: currentJson.main?.temp,
        feelsLike: currentJson.main?.feels_like,
        humidity: currentJson.main?.humidity,
        windSpeed: currentJson.wind?.speed,
        condition: currentJson.weather?.[0]?.main || '',
        description: currentJson.weather?.[0]?.description || '',
        icon: currentJson.weather?.[0]?.icon || '01d',
      },
      daily: aggregateDailyForecast(forecastJson.list),
      fetchedAt: now,
    };

    memoryCache.set(cacheKey, payload);
    await setWeatherCache(cacheKey, payload);

    return { ...payload, isCached: false };
  } catch (err) {
    // Fallback to stale cache if available
    const stale = memoryCache.get(cacheKey) || (await getWeatherCache(cacheKey));
    if (stale) {
      return {
        ...stale,
        isCached: true,
        error: err?.name === 'AbortError' ? 'Request timed out. Showing cached weather.' : 'Offline or network error. Showing cached weather.',
      };
    }

    const message =
      err?.name === 'AbortError'
        ? 'Weather request timed out after 10 seconds.'
        : err?.message || 'Unable to fetch weather.';

    return {
      current: null,
      daily: [],
      fetchedAt: null,
      isCached: false,
      error: message,
    };
  }
}
