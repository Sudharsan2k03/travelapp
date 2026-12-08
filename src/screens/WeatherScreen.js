import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { useWeather } from '../hooks/useWeather';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { EmptyState } from '../components/EmptyState';
import { PrimaryButton } from '../components/Button';
import { CitySearchBox } from '../components/CitySearchBox';
import { WeatherForecastView } from '../components/WeatherForecastView';

export function WeatherScreen({ navigation, tripId: propTripId }) {
  const isEmbedded = Boolean(propTripId);
  const { colors, typography, spacing } = useTheme();
  const { trips, settings } = useTrips();
  const units = settings.weatherUnits || 'metric';

  const [searchedCity, setSearchedCity] = useState(null);

  const trip = trips.find((t) => t.id === propTripId);
  const destinations = useMemo(
    () => [...(trip?.destinations || [])].sort((a, b) => a.order - b.order),
    [trip?.destinations]
  );
  const [selectedDestId, setSelectedDestId] = useState(destinations[0]?.id || null);

  useEffect(() => {
    if (destinations.length > 0 && !destinations.some((d) => d.id === selectedDestId)) {
      setSelectedDestId(destinations[0].id);
    } else if (destinations.length === 0 && selectedDestId !== null) {
      setSelectedDestId(null);
    }
  }, [destinations, selectedDestId]);

  const activeTarget = isEmbedded
    ? destinations.find((d) => d.id === selectedDestId) || null
    : searchedCity;

  const { data, loading, refreshing, refresh } = useWeather(activeTarget);

  if (isEmbedded && !trip) return null;

  return (
    <Screen safe={!isEmbedded}>
      {!isEmbedded ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <Text style={[typography.title, { color: colors.text, marginBottom: spacing.sm }]}>
            Weather
          </Text>
          <CitySearchBox
            onSelectCity={(city) => setSearchedCity(city)}
            placeholder="Search any city (e.g. Ooty, IN)"
          />
        </View>
      ) : destinations.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            gap: spacing.sm,
          }}
          style={{ maxHeight: 56 }}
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
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: 16, flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        {!activeTarget ? (
          <EmptyState
            icon="partly-sunny-outline"
            title={isEmbedded ? 'No destinations added' : 'Check city weather'}
            subtitle={
              isEmbedded
                ? 'Add a destination in Destinations to view its weather.'
                : 'Search a city to check weather and start a trip.'
            }
          />
        ) : (
          <View>
            <View style={[styles.headerRow, { marginBottom: spacing.sm }]}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.sectionHeader, { color: colors.text }]} numberOfLines={1}>
                  {activeTarget.name}
                  {activeTarget.country ? `, ${activeTarget.country}` : ''}
                </Text>
              </View>
              {!isEmbedded ? (
                <PrimaryButton
                  title="Create trip here"
                  onPress={() =>
                    navigation.navigate('TripForm', { initialDestination: activeTarget })
                  }
                  style={{
                    minHeight: 44,
                    paddingVertical: spacing.xs,
                    paddingHorizontal: spacing.md,
                  }}
                />
              ) : null}
            </View>

            {loading && !data ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : data?.error && !data?.current ? (
              <Card>
                <Text style={[typography.body, { color: colors.warning }]}>{data.error}</Text>
              </Card>
            ) : (
              <WeatherForecastView data={data} units={units} />
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
