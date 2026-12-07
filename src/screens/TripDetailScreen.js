import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { ProgressBar } from '../components/ProgressBar';
import { PackingListScreen } from './PackingListScreen';
import { WeatherScreen } from './WeatherScreen';
import { BudgetScreen } from './BudgetScreen';
import { DestinationsScreen } from './DestinationsScreen';
import { formatCurrency, formatDateRange, getTripDays, getTripStatus } from '../utils/format';

const TABS = ['Overview', 'Packing', 'Weather', 'Budget', 'Destinations'];

export function TripDetailScreen({ navigation, route }) {
  const { tripId } = route.params;
  const { colors, typography, spacing } = useTheme();
  const { trips, deleteTrip } = useTrips();

  const trip = trips.find((t) => t.id === tripId);
  const [activeTab, setActiveTab] = useState('Overview');

  const summary = useMemo(() => {
    if (!trip) return null;
    const days = getTripDays(trip.startDate, trip.endDate);
    const status = getTripStatus(trip.startDate, trip.endDate);
    const totalItems = trip.packingItems?.length || 0;
    const checkedItems = trip.packingItems?.filter((i) => i.checked).length || 0;
    const totalSpent = (trip.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const sortedDests = [...(trip.destinations || [])].sort((a, b) => a.order - b.order);
    return {
      days,
      status,
      totalItems,
      checkedItems,
      packProgress: totalItems > 0 ? checkedItems / totalItems : 0,
      totalSpent,
      budget: Number(trip.budget) || 0,
      destCount: sortedDests.length,
      nextDest: sortedDests[0]?.name || 'None added yet',
    };
  }, [trip]);

  if (!trip || !summary) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>Trip not found.</Text>
        </View>
      </SafeAreaView>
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h2, { color: colors.text }]} numberOfLines={1}>
              {trip.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {formatDateRange(trip.startDate, trip.endDate)} • {summary.days}{' '}
              {summary.days === 1 ? 'day' : 'days'}
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('TripForm', { tripId: trip.id })}
            accessibilityLabel="Edit trip"
            style={styles.iconBtn}
          >
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={handleDelete}
            accessibilityLabel="Delete trip"
            style={styles.iconBtn}
          >
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingTop: spacing.md }}
        >
          {TABS.map((tab) => (
            <Chip
              key={tab}
              label={tab}
              selected={activeTab === tab}
              onPress={() => setActiveTab(tab)}
            />
          ))}
        </ScrollView>
      </View>

      {activeTab === 'Overview' ? (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
          <Card>
            <Text style={[typography.captionBold, { color: colors.primary }]}>
              {summary.status.label}
            </Text>
            <Text style={[typography.h3, { color: colors.text, marginTop: 4 }]}>
              Next destination: {summary.nextDest}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
              {summary.destCount} {summary.destCount === 1 ? 'destination' : 'destinations'} planned
            </Text>
          </Card>

          <Card>
            <View style={styles.rowBetween}>
              <Text style={[typography.bodyBold, { color: colors.text }]}>Packing Progress</Text>
              <Text style={[typography.captionBold, { color: colors.primary }]}>
                {summary.checkedItems}/{summary.totalItems}
              </Text>
            </View>
            <ProgressBar progress={summary.packProgress} style={{ marginTop: spacing.sm }} />
          </Card>

          <Card>
            <View style={styles.rowBetween}>
              <Text style={[typography.bodyBold, { color: colors.text }]}>Budget Status</Text>
              <Text style={[typography.captionBold, { color: colors.text }]}>
                {formatCurrency(summary.totalSpent)}
                {summary.budget > 0 ? ` / ${formatCurrency(summary.budget)}` : ' spent'}
              </Text>
            </View>
            {summary.budget > 0 ? (
              <ProgressBar
                progress={summary.totalSpent / summary.budget}
                color={
                  summary.totalSpent >= summary.budget
                    ? colors.danger
                    : summary.totalSpent >= summary.budget * 0.8
                    ? colors.warning
                    : colors.success
                }
                style={{ marginTop: spacing.sm }}
              />
            ) : null}
          </Card>
        </ScrollView>
      ) : activeTab === 'Packing' ? (
        <PackingListScreen tripId={trip.id} />
      ) : activeTab === 'Weather' ? (
        <WeatherScreen tripId={trip.id} />
      ) : activeTab === 'Budget' ? (
        <BudgetScreen tripId={trip.id} />
      ) : (
        <DestinationsScreen tripId={trip.id} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { borderBottomWidth: 1 },
  headerTop: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
