import React, { useMemo } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { useWeather } from '../hooks/useWeather';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { WeatherForecastView } from '../components/WeatherForecastView';
import { generatePackingList } from '../services/packingGenerator';
import { getTripDays } from '../utils/format';

export function DestinationWeatherScreen({ route }) {
  const { destination, tripId } = route.params || {};
  const { colors, typography, spacing } = useTheme();
  const { trips, tripTypes, settings } = useTrips();
  const units = settings.weatherUnits || 'metric';

  const trip = trips.find((t) => t.id === tripId);
  const { data, loading, refreshing, refresh } = useWeather(destination);

  const packingNote = useMemo(() => {
    if (!data?.daily?.length || !trip || !destination) return null;
    const typeObj = tripTypes.find((tt) => tt.name === trip.tripTypeName) || trip.tripTypeName;
    const days = getTripDays(trip.startDate, trip.endDate);
    const items = generatePackingList({
      tripType: typeObj,
      days,
      destinations: [destination],
      forecasts: { [destination.id || destination.name]: data },
    });
    const destItems = items.filter((i) => i.sourceLabel);
    if (destItems.length === 0) {
      return 'Mild weather expected — standard packing items should be plenty.';
    }
    return `What to pack: ${destItems.map((i) => i.text).join(', ')}.`;
  }, [data, trip, tripTypes, destination]);

  return (
    <Screen safe={false}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32, flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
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
      </ScrollView>
    </Screen>
  );
}
