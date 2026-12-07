import { useTrips } from '../context/TripsContext';

/**
 * Convenience hook exposing storage-backed trips, settings, and actions.
 */
export function useStorage() {
  return useTrips();
}
