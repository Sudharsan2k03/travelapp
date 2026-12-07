import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Chip } from './Chip';

export function TripPicker({ selectedId, onSelect }) {
  const { spacing } = useTheme();
  const { trips, selectedTripId, setSelectedTripId } = useTrips();

  if (!trips.length) return null;

  const activeId = selectedId !== undefined ? selectedId : selectedTripId;
  const handleSelect = onSelect || setSelectedTripId;

  return (
    <View style={{ marginBottom: spacing.sm }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
      >
        {trips.map((trip) => (
          <Chip
            key={trip.id}
            label={trip.name}
            selected={trip.id === activeId}
            onPress={() => handleSelect(trip.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
