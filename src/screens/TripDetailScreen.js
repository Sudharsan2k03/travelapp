import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { useWeather } from '../hooks/useWeather';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { ProgressBar } from '../components/ProgressBar';
import { DangerButton, SecondaryButton } from '../components/Button';
import { mapWeatherIcon } from '../components/WeatherForecastView';
import { PackingListScreen } from './PackingListScreen';
import { WeatherScreen } from './WeatherScreen';
import { BudgetScreen } from './BudgetScreen';
import { DestinationsScreen } from './DestinationsScreen';
import {
  formatCurrency,
  formatDateRange,
  formatTemp,
  getTripDays,
  getTripStatus,
} from '../utils/format';

const SECTIONS = ['Overview', 'Packing', 'Weather', 'Budget', 'Destinations'];

export function TripDetailScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { colors, typography, spacing } = useTheme();
  const { trips, settings, deleteTrip } = useTrips();

  const trip = trips.find((t) => t.id === tripId);
  const [activeSection, setActiveSection] = useState('Overview');

  const sortedDestinations = useMemo(
    () => [...(trip?.destinations || [])].sort((a, b) => a.order - b.order),
    [trip?.destinations]
  );
  const firstDest = sortedDestinations[0] || null;
  const { data: firstWeather } = useWeather(firstDest);

  const summary = useMemo(() => {
    if (!trip) return null;
    const days = getTripDays(trip.startDate, trip.endDate);
    const status = getTripStatus(trip.startDate, trip.endDate);
    const totalItems = trip.packingItems?.length || 0;
    const checkedItems = trip.packingItems?.filter((i) => i.checked).length || 0;
    const totalSpent = (trip.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const budget = trip.budget ? Number(trip.budget) : null;
    const remaining = budget !== null ? budget - totalSpent : null;
    const budgetPct = budget ? Math.round((totalSpent / budget) * 100) : 0;

    return {
      days,
      status,
      totalItems,
      checkedItems,
      packProgress: totalItems > 0 ? checkedItems / totalItems : 0,
      totalSpent,
      budget,
      remaining,
      budgetPct,
      destCount: sortedDestinations.length,
      nextDest: sortedDestinations[0]?.name || 'None added yet',
    };
  }, [trip, sortedDestinations]);

  if (!trip || !summary) {
    return (
      <Screen style={styles.center}>
        <Text style={[typography.body, { color: colors.textMuted }]}>Trip not found.</Text>
      </Screen>
    );
  }

  const handleDelete = () => {
    Alert.alert('Delete Trip', `Delete "${trip.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTrip(trip.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen safe={false}>
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm }}
        >
          {SECTIONS.map((sec) => (
            <Chip
              key={sec}
              label={sec}
              selected={activeSection === sec}
              onPress={() => setActiveSection(sec)}
            />
          ))}
        </ScrollView>
      </View>

      <View style={{ flex: 1 }}>
        {activeSection === 'Overview' ? (
          <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32 }}>
            <Card style={{ marginBottom: spacing.md }}>
              <Text style={[typography.title, { color: colors.text }]}>{trip.name}</Text>
              <Text style={[typography.body, { color: colors.textMuted, marginTop: 4 }]}>
                {trip.tripTypeName || 'Other'} · {formatDateRange(trip.startDate, trip.endDate)}
              </Text>
              <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
                <Text style={[typography.bodyBold, { color: colors.primary }]}>
                  {summary.status.status === 'ongoing'
                    ? 'Ongoing'
                    : summary.status.status === 'completed'
                    ? 'Completed'
                    : summary.status.label}
                </Text>
                <Text style={[typography.body, { color: colors.textMuted }]}>
                  {summary.days} {summary.days === 1 ? 'day' : 'days'}
                </Text>
              </View>
            </Card>

            {firstDest ? (
              <Card style={{ marginBottom: spacing.md }}>
                <Text style={[typography.captionBold, { color: colors.textMuted, marginBottom: 6 }]}>
                  Current weather · {firstDest.name}
                </Text>
                {firstWeather?.current ? (
                  <View style={styles.rowBetween}>
                    <View style={styles.rowCenter}>
                      <Ionicons
                        name={mapWeatherIcon(firstWeather.current.icon)}
                        size={26}
                        color={colors.primary}
                      />
                      <Text style={[typography.sectionHeader, { color: colors.text, marginLeft: 8 }]}>
                        {formatTemp(firstWeather.current.temp, settings.weatherUnits)}
                      </Text>
                    </View>
                    <Text
                      style={[typography.body, { color: colors.textMuted, textTransform: 'capitalize' }]}
                    >
                      {firstWeather.current.description || firstWeather.current.condition}
                    </Text>
                  </View>
                ) : (
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {firstWeather?.error || 'Loading weather...'}
                  </Text>
                )}
              </Card>
            ) : null}

            <Card style={{ marginBottom: spacing.md }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.sectionHeader, { color: colors.text }]}>Packing</Text>
                <Text style={[typography.bodyBold, { color: colors.primary }]}>
                  {summary.checkedItems}/{summary.totalItems} packed
                </Text>
              </View>
              <ProgressBar progress={summary.packProgress} color={colors.primary} style={{ marginTop: spacing.sm }} />
            </Card>

            <Card style={{ marginBottom: spacing.md }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.sectionHeader, { color: colors.text }]}>Budget</Text>
                <Text style={[typography.bodyBold, { color: colors.text }]}>
                  {summary.budget !== null
                    ? `${formatCurrency(summary.totalSpent)} (${summary.budgetPct}%)`
                    : `${formatCurrency(summary.totalSpent)} spent`}
                </Text>
              </View>
              {summary.budget !== null ? (
                <>
                  <ProgressBar
                    progress={summary.budgetPct / 100}
                    color={
                      summary.budgetPct >= 100
                        ? colors.danger
                        : summary.budgetPct >= 80
                        ? colors.warning
                        : colors.success
                    }
                    style={{ marginTop: spacing.sm }}
                  />
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: summary.remaining < 0 ? colors.danger : colors.textMuted,
                        marginTop: 6,
                      },
                    ]}
                  >
                    Remaining: {formatCurrency(summary.remaining)}
                  </Text>
                </>
              ) : null}
            </Card>

            <Card style={{ marginBottom: spacing.lg }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.sectionHeader, { color: colors.text }]}>Destinations</Text>
                <Text style={[typography.bodyBold, { color: colors.text }]}>
                  {summary.destCount}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Next destination: {summary.nextDest}
              </Text>
            </Card>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <SecondaryButton
                title="Edit trip"
                onPress={() => navigation.navigate('TripForm', { tripId: trip.id })}
                style={{ flex: 1 }}
              />
              <DangerButton title="Delete trip" onPress={handleDelete} style={{ flex: 1 }} />
            </View>
          </ScrollView>
        ) : null}

        {activeSection === 'Packing' ? <PackingListScreen tripId={trip.id} /> : null}
        {activeSection === 'Weather' ? <WeatherScreen tripId={trip.id} /> : null}
        {activeSection === 'Budget' ? <BudgetScreen tripId={trip.id} /> : null}
        {activeSection === 'Destinations' ? (
          <DestinationsScreen tripId={trip.id} navigation={navigation} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    borderBottomWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
