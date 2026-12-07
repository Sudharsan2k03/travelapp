import { fetchWithTimeout, getOpenWeatherApiKey } from './weather';

const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

/**
 * Geocodes a city/destination name using OpenWeatherMap Geocoding API.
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
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return { found: false, error: 'Please enter a destination name.' };
  }

  const apiKey = getOpenWeatherApiKey();
  if (!apiKey) {
    return { found: false, error: 'MISSING_API_KEY' };
  }

  try {
    const url = `${GEO_URL}?q=${encodeURIComponent(trimmed)}&limit=1&appid=${apiKey}`;
    const res = await fetchWithTimeout(url);

    if (res.status === 401) {
      return { found: false, error: 'Invalid OpenWeatherMap API key.' };
    }
    if (res.status === 429) {
      return { found: false, error: 'Rate limit reached. Try again later.' };
    }
    if (!res.ok) {
      return { found: false, error: `Geocoding failed (${res.status}).` };
    }

    const results = await res.json();
    if (!Array.isArray(results) || results.length === 0) {
      return { found: false, error: 'City not found, try "City, Country"' };
    }

    const best = results[0];
    return {
      found: true,
      name: best.name || trimmed,
      lat: best.lat,
      lon: best.lon,
      country: best.country || '',
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { found: false, error: 'Location lookup timed out.' };
    }
    return { found: false, error: 'Network error while looking up location.' };
  }
}
