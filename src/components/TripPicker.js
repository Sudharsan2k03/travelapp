import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTrips } from '../context/TripsContext';
import { Chip } from './Chip';

export function TripPicker() {
  const { trips, selectedTripId, setSelectedTripId } = useTrips();

  if (trips.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {trips.map((trip) => (
          <Chip
            key={trip.id}
            label={trip.name}
            selected={trip.id === selectedTripId}
            onPress={() => setSelectedTripId(trip.id)}
            style={styles.chip}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  scroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    marginRight: 8,
  },
});
