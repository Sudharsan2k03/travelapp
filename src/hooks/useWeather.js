import { useCallback, useEffect, useState } from 'react';
import { fetchWeatherForLocation } from '../services/weather';

/**
 * Hook to fetch and cache weather for a destination.
 * @param {{ lat?: number, lon?: number, name?: string } | null} destination
 */
export function useWeather(destination) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (forceRefresh = false) => {
      if (!destination || destination.lat === null || destination.lat === undefined) {
        setData(null);
        return;
      }
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const result = await fetchWeatherForLocation({
          lat: destination.lat,
          lon: destination.lon,
          name: destination.name,
          forceRefresh,
        });
        setData(result);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [destination?.lat, destination?.lon, destination?.name]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { data, loading, refreshing, refresh };
}
