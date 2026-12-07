import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ProgressBar } from '../components/ProgressBar';
import { PrimaryButton } from '../components/Button';
import { getTripTypeInfo } from '../constants/tripTypes';
import { formatCurrency, formatDateRange, getTripStatus } from '../utils/format';

function TripCard({ trip, onPress, onLongPress }) {
  const { colors, typography, spacing, radius } = useTheme();
  const typeInfo = getTripTypeInfo(trip.tripType);
  const status = getTripStatus(trip.startDate, trip.endDate);

  const totalItems = trip.packingItems?.length || 0;
  const checkedItems = trip.packingItems?.filter((i) => i.checked).length || 0;
  const packProgress = totalItems > 0 ? checkedItems / totalItems : 0;

  const totalSpent = (trip.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const budget = Number(trip.budget) || 0;
  const budgetProgress = budget > 0 ? totalSpent / budget : 0;

  const statusColor =
    status.status === 'ongoing'
      ? colors.success
      : status.status === 'upcoming'
      ? colors.primary
      : colors.textMuted;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`Open trip ${trip.name}`}
      style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1, marginBottom: spacing.md }]}
    >
      <Card>
        <View style={styles.cardHeader}>
          <View style={[styles.iconBox, { backgroundColor: colors.primaryLight, borderRadius: radius.md }]}>
            <Ionicons name={typeInfo.icon} size={22} color={colors.primary} />
          </View>
          <View style={styles.cardTitleWrap}>
            <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
              {trip.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
              {formatDateRange(trip.startDate, trip.endDate)}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: colors.surfaceSecondary, borderRadius: radius.full }]}>
            <Text style={[typography.small, { color: statusColor }]}>{status.label}</Text>
          </View>
        </View>

        <View style={[styles.metaRow, { marginTop: spacing.md }]}>
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
            <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>
              {trip.destinations?.length || 0} destinations
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="checkbox-outline" size={15} color={colors.textSecondary} />
            <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>
              {checkedItems}/{totalItems} packed
            </Text>
          </View>
        </View>

        <View style={{ marginTop: spacing.sm }}>
          <ProgressBar progress={packProgress} color={colors.primary} height={6} />
        </View>

        {budget > 0 ? (
          <View style={{ marginTop: spacing.md }}>
            <View style={styles.budgetRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Budget</Text>
              <Text
                style={[
                  typography.captionBold,
                  { color: budgetProgress >= 1 ? colors.danger : colors.text },
                ]}
              >
                {formatCurrency(totalSpent)} / {formatCurrency(budget)}
              </Text>
            </View>
            <ProgressBar
              progress={budgetProgress}
              color={
                budgetProgress >= 1
                  ? colors.danger
                  : budgetProgress >= 0.8
                  ? colors.warning
                  : colors.success
              }
              height={6}
              style={{ marginTop: 4 }}
            />
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

export function HomeScreen({ navigation }) {
  const { colors, typography, spacing, radius, shadows } = useTheme();
  const { trips, loading, corrupted, deleteTrip, duplicateTrip, resetAllData, setSelectedTripId } =
    useTrips();

  const handleTripActions = useCallback(
    (trip) => {
      Alert.alert(trip.name, 'Choose an action', [
        {
          text: 'Duplicate',
          onPress: () => duplicateTrip(trip.id),
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete Trip',
              `Are you sure you want to delete "${trip.name}"? This cannot be undone.`,
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteTrip(trip.id) },
              ]
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
    [deleteTrip, duplicateTrip]
  );

  const openTrip = useCallback(
    (trip) => {
      setSelectedTripId(trip.id);
      navigation.navigate('TripDetail', { tripId: trip.id });
    },
    [navigation, setSelectedTripId]
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
        <Text style={[typography.h1, { color: colors.text }]}>My Trips</Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          Local-only travel & packing planner
        </Text>
      </View>

      {corrupted ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.dangerLight, marginHorizontal: spacing.lg, borderRadius: radius.md },
          ]}
        >
          <Text style={[typography.captionBold, { color: colors.danger, flex: 1 }]}>
            Saved data was corrupted and could not be read.
          </Text>
          <PrimaryButton
            title="Reset data"
            variant="danger"
            onPress={resetAllData}
            style={{ minHeight: 36, paddingHorizontal: 12 }}
          />
        </View>
      ) : null}

      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingHorizontal: spacing.lg, paddingBottom: 96 },
          trips.length === 0 && styles.emptyList,
        ]}
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            onPress={() => openTrip(item)}
            onLongPress={() => handleTripActions(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="airplane-outline"
            title="No trips yet"
            subtitle="Create your first trip to get smart packing suggestions, weather forecasts, and budget tracking."
            actionLabel="Create New Trip"
            onAction={() => navigation.navigate('TripForm')}
          />
        }
      />

      <Pressable
        onPress={() => navigation.navigate('TripForm')}
        accessibilityRole="button"
        accessibilityLabel="Create new trip"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            borderRadius: radius.full,
            opacity: pressed ? 0.9 : 1,
          },
          shadows.md,
        ]}
      >
        <Ionicons name="add" size={24} color={colors.white} />
        <Text style={[typography.bodyBold, { color: colors.white, marginLeft: 6 }]}>New Trip</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {},
  listContent: { paddingTop: 4 },
  emptyList: { flexGrow: 1, justifyContent: 'center' },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cardTitleWrap: { flex: 1, marginLeft: 12, marginRight: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    height: 52,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
