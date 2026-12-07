import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { useWeather } from '../hooks/useWeather';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { EmptyState } from '../components/EmptyState';
import { TripPicker } from '../components/TripPicker';
import { formatDate, formatTemp, formatWindSpeed, getTripDays } from '../utils/format';
import { generatePackingList } from '../services/packingGenerator';

export function WeatherScreen({ tripId: propTripId }) {
  const isEmbedded = Boolean(propTripId);
  const { colors, typography, spacing, radius } = useTheme();
  const { trips, selectedTripId, settings } = useTrips();
  const units = settings.weatherUnits || 'metric';

  const activeTripId = propTripId || selectedTripId;
  const trip = trips.find((t) => t.id === activeTripId);
  const destinations = useMemo(
    () => [...(trip?.destinations || [])].sort((a, b) => a.order - b.order),
    [trip?.destinations]
  );

  const [selectedDestId, setSelectedDestId] = useState(destinations[0]?.id || null);

  useEffect(() => {
    if (destinations.length > 0 && !destinations.some((d) => d.id === selectedDestId)) {
      setSelectedDestId(destinations[0].id);
    } else if (destinations.length === 0) {
      setSelectedDestId(null);
    }
  }, [destinations, selectedDestId]);

  const activeDest = destinations.find((d) => d.id === selectedDestId) || null;
  const { data, loading, refreshing, refresh } = useWeather(activeDest);

  const packingNote = useMemo(() => {
    if (!data?.daily?.length || !trip) return null;
    const days = getTripDays(trip.startDate, trip.endDate);
    const { items } = generatePackingList({
      tripType: trip.tripType,
      days,
      weather: data,
    });
    const weatherSpecific = items.filter((i) =>
      ['Sunscreen', 'Cap', 'Light cotton clothes', 'Jacket or sweater', 'Umbrella or raincoat'].includes(
        i.text
      )
    );
    if (weatherSpecific.length === 0) {
      return 'Mild weather expected — standard packing items should be plenty.';
    }
    return `Recommended for this forecast: ${weatherSpecific.map((i) => i.text).join(', ')}.`;
  }, [data, trip]);

  const Container = isEmbedded ? View : SafeAreaView;
  const containerProps = isEmbedded ? {} : { edges: ['top'] };

  if (!trip) {
    return (
      <Container style={[styles.container, { backgroundColor: colors.background }]} {...containerProps}>
        <EmptyState
          icon="partly-sunny-outline"
          title="No trip selected"
          subtitle="Create a trip and add destinations to view weather forecasts."
        />
      </Container>
    );
  }

  return (
    <Container style={[styles.container, { backgroundColor: colors.background }]} {...containerProps}>
      {!isEmbedded ? (
        <View style={{ paddingTop: spacing.md }}>
          <TripPicker />
        </View>
      ) : null}

      {destinations.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: 8 }}
          style={{ maxHeight: 52 }}
        >
          {destinations.map((dest) => (
            <Chip
              key={dest.id}
              label={dest.name}
              selected={dest.id === selectedDestId}
              onPress={() => setSelectedDestId(dest.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32, flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        {destinations.length === 0 ? (
          <EmptyState
            icon="location-outline"
            title="No destinations added"
            subtitle="Add a destination to this trip to see its current weather and 5-day forecast."
          />
        ) : loading && !data ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 8 }]}>
              Fetching forecast...
            </Text>
          </View>
        ) : data?.error === 'MISSING_API_KEY' ? (
          <Card>
            <View style={styles.row}>
              <Ionicons name="key-outline" size={24} color={colors.warning} />
              <Text style={[typography.h3, { color: colors.text, marginLeft: 10 }]}>
                Weather API Key Missing
              </Text>
            </View>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
              To view live weather, add your OpenWeatherMap API key to your `.env` file as
              `EXPO_PUBLIC_OPENWEATHER_API_KEY=your_key` and restart Expo.
            </Text>
          </Card>
        ) : data?.error && !data?.current ? (
          <Card>
            <Text style={[typography.h3, { color: colors.danger }]}>Weather Unavailable</Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6 }]}>
              {data.error}
            </Text>
          </Card>
        ) : data?.current ? (
          <>
            {data.isCached ? (
              <View
                style={[
                  styles.cacheBanner,
                  {
                    backgroundColor: colors.warningLight,
                    borderRadius: radius.md,
                    marginBottom: spacing.md,
                  },
                ]}
              >
                <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
                <Text style={[typography.caption, { color: colors.text, marginLeft: 8, flex: 1 }]}>
                  {data.error || 'Showing cached weather'} • Last updated{' '}
                  {data.fetchedAt ? formatDate(new Date(data.fetchedAt).toISOString()) : ''}
                </Text>
              </View>
            ) : null}

            <Card style={{ marginBottom: spacing.md }}>
              <Text style={[typography.captionBold, { color: colors.primary }]}>
                {activeDest?.name}
                {activeDest?.country ? `, ${activeDest.country}` : ''}
              </Text>
              <View style={[styles.currentRow, { marginTop: spacing.sm }]}>
                <Text style={[styles.bigTemp, { color: colors.text }]}>
                  {formatTemp(data.current.temp, units)}
                </Text>
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={[typography.h3, { color: colors.text }]}>
                    {data.current.condition}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    Feels like {formatTemp(data.current.feelsLike, units)} • Humidity{' '}
                    {data.current.humidity}%
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    Wind {formatWindSpeed(data.current.windSpeed, units)}
                  </Text>
                </View>
              </View>
            </Card>

            {packingNote ? (
              <Card style={{ marginBottom: spacing.md, backgroundColor: colors.primaryLight }}>
                <View style={styles.row}>
                  <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
                  <Text style={[typography.bodyBold, { color: colors.text, marginLeft: 8 }]}>
                    What to Pack
                  </Text>
                </View>
                <Text style={[typography.body, { color: colors.text, marginTop: 6 }]}>
                  {packingNote}
                </Text>
              </Card>
            ) : null}

            <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.sm }]}>
              5-Day Forecast
            </Text>
            {data.daily.map((day) => (
              <Card key={day.date} style={{ marginBottom: spacing.sm, padding: spacing.md }}>
                <View style={styles.forecastRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyBold, { color: colors.text }]}>
                      {formatDate(day.date)}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      {day.condition} • Rain {day.rainProb}%
                    </Text>
                  </View>
                  <Text style={[typography.bodyBold, { color: colors.text }]}>
                    {formatTemp(day.minTemp, units)} / {formatTemp(day.maxTemp, units)}
                  </Text>
                </View>
              </Card>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  row: { flexDirection: 'row', alignItems: 'center' },
  cacheBanner: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  currentRow: { flexDirection: 'row', alignItems: 'center' },
  bigTemp: { fontSize: 44, fontWeight: '700' },
  forecastRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
