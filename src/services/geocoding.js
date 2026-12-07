import { fetchWithTimeout, getOpenWeatherApiKey } from './weather';

const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

/**
 * Searches cities using the OpenWeatherMap Geocoding API.
 * @param {string} query
 * @param {number} limit
 * @returns {Promise<{
 *   results: Array<{ name: string, state?: string, country: string, lat: number, lon: number }>,
 *   error?: string
 * }>}
 */
export async function searchCities(query, limit = 6) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return { results: [] };
  }

  const apiKey = getOpenWeatherApiKey();
  if (!apiKey) {
    return { results: [], error: 'Weather key is not active yet. Check your .env file.' };
  }

  try {
    const url = `${GEO_URL}?q=${encodeURIComponent(trimmed)}&limit=${limit}&appid=${apiKey}`;
    const res = await fetchWithTimeout(url);

    if (res.status === 401) {
      return { results: [], error: 'Weather key is not active yet. Check your .env file.' };
    }
    if (res.status === 429) {
      return { results: [], error: 'Too many requests. Try again in a few minutes.' };
    }
    if (!res.ok) {
      return { results: [], error: `Location lookup failed (${res.status}).` };
    }

    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      return { results: [], error: "City not found. Try 'City, Country'." };
    }

    const results = data.map((item) => ({
      name: item.name || trimmed,
      state: item.state || '',
      country: item.country || '',
      lat: item.lat,
      lon: item.lon,
    }));

    return { results };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { results: [], error: 'Location lookup timed out.' };
    }
    return { results: [], error: 'No internet connection.' };
  }
}

/**
 * Geocodes a single destination query and returns the top match.
 * @param {string} query
 * @returns {Promise<{
 *   found: boolean,
 *   name?: string,
 *   lat?: number,
 *   lon?: number,
 *   country?: string,
 *   error?: string
 * }>}
 */
export async function geocodeDestination(query) {
  const { results, error } = await searchCities(query, 1);
  if (error) return { found: false, error };
  if (!results.length) return { found: false, error: "City not found. Try 'City, Country'." };
  const best = results[0];
  return {
    found: true,
    name: best.name,
    lat: best.lat,
    lon: best.lon,
    country: best.country,
  };
}
