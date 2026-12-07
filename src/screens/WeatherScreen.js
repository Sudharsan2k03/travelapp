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
import { generatePackingList } from '../services/packingGenerator';
import { getTripDays } from '../utils/format';

export function WeatherScreen({ navigation, tripId: propTripId }) {
  const isEmbedded = Boolean(propTripId);
  const { colors, typography, spacing } = useTheme();
  const { trips, tripTypes, settings } = useTrips();
  const units = settings.weatherUnits || 'metric';

  // Standalone city search state
  const [searchedCity, setSearchedCity] = useState(null);

  // Embedded trip destination state
  const trip = trips.find((t) => t.id === propTripId);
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

  const activeTarget = isEmbedded
    ? destinations.find((d) => d.id === selectedDestId) || null
    : searchedCity;

  const { data, loading, refreshing, refresh } = useWeather(activeTarget);

  const packingNote = useMemo(() => {
    if (!isEmbedded || !data?.daily?.length || !trip) return null;
    const typeObj = tripTypes.find((tt) => tt.name === trip.tripTypeName) || trip.tripTypeName;
    const days = getTripDays(trip.startDate, trip.endDate);
    const items = generatePackingList({
      tripType: typeObj,
      days,
      destinations: activeTarget ? [activeTarget] : [],
      forecasts: activeTarget ? { [activeTarget.id || activeTarget.name]: data } : {},
    });
    const destItems = items.filter((i) => i.sourceLabel);
    if (destItems.length === 0) {
      return 'Mild weather expected — standard packing items should be plenty.';
    }
    return `What to pack: ${destItems.map((i) => i.text).join(', ')}.`;
  }, [isEmbedded, data, trip, tripTypes, activeTarget]);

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
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm }}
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
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32, flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        {!activeTarget ? (
          <EmptyState
            icon="partly-sunny-outline"
            title={isEmbedded ? 'No destinations added' : 'Search a city'}
            subtitle={
              isEmbedded
                ? 'Add a destination in the Destinations tab to view its weather.'
                : 'Search any city above to check current conditions, 5-day forecast, and start a trip.'
            }
          />
        ) : (
          <View>
            <View style={[styles.headerRow, { marginBottom: spacing.md }]}>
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
                  style={{ minHeight: 40, paddingVertical: spacing.xs, paddingHorizontal: spacing.md }}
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
              <>
                <WeatherForecastView data={data} units={units} />
                {packingNote ? (
                  <Card alt style={{ marginTop: spacing.md }}>
                    <Text style={[typography.captionBold, { color: colors.primary, marginBottom: 4 }]}>
                      What to pack
                    </Text>
                    <Text style={[typography.body, { color: colors.text }]}>{packingNote}</Text>
                  </Card>
                ) : null}
              </>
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
