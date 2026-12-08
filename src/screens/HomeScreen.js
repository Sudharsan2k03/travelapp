import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ProgressBar } from '../components/ProgressBar';
import { DangerButton, PrimaryButton, SecondaryButton } from '../components/Button';
import { ModalSheet } from '../components/ModalSheet';
import { CitySearchBox } from '../components/CitySearchBox';
import { getTripTypeIcon } from '../constants/tripTypes';
import { formatCurrency, formatDateRange, getTripStatus } from '../utils/format';

function TripCard({ trip, tripTypes, onPress, onLongPress }) {
  const { colors, typography, spacing, radius } = useTheme();
  const typeObj = tripTypes.find((t) => t.name === trip.tripTypeName);
  const iconName = getTripTypeIcon(typeObj) || 'airplane-outline';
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
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft, borderRadius: radius.input }]}>
            <Ionicons name={iconName} size={22} color={colors.primary} />
          </View>
          <View style={styles.cardTitleWrap}>
            <Text style={[typography.sectionHeader, { color: colors.text }]} numberOfLines={1}>
              {trip.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
              {trip.tripTypeName || 'Other'} · {formatDateRange(trip.startDate, trip.endDate)}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
            <Text style={[typography.captionBold, { color: statusColor }]}>{status.label}</Text>
          </View>
        </View>

        <View style={[styles.metaRow, { marginTop: spacing.md }]}>
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={15} color={colors.textMuted} />
            <Text style={[typography.caption, { color: colors.textMuted, marginLeft: 4 }]}>
              {trip.destinations?.length || 0} destinations
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="checkbox-outline" size={15} color={colors.textMuted} />
            <Text style={[typography.caption, { color: colors.textMuted, marginLeft: 4 }]}>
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
              <Text style={[typography.caption, { color: colors.textMuted }]}>Budget</Text>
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
  const { colors, typography, spacing, radius } = useTheme();
  const { trips, tripTypes, loading, corrupted, deleteTrip, duplicateTrip, resetAllData } =
    useTrips();

  const [newTripModalVisible, setNewTripModalVisible] = useState(false);
  const [selectedCity, setSelectedCity] = useState(null);

  const handleLongPress = useCallback(
    (trip) => {
      Alert.alert(trip.name, 'Choose an action', [
        {
          text: 'Edit',
          onPress: () => navigation.navigate('TripForm', { tripId: trip.id }),
        },
        {
          text: 'Duplicate',
          onPress: () => duplicateTrip(trip.id),
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Delete Trip', `Delete "${trip.name}"? This cannot be undone.`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteTrip(trip.id) },
            ]),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
    [navigation, duplicateTrip, deleteTrip]
  );

  const openNewTripSearch = () => {
    setSelectedCity(null);
    setNewTripModalVisible(true);
  };

  const handleCreateTripHere = (city = null) => {
    setNewTripModalVisible(false);
    navigation.navigate('TripForm', city ? { initialDestination: city } : {});
  };

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
        <Text style={[typography.title, { color: colors.text }]}>Trips</Text>
      </View>

      {corrupted ? (
        <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
          <Card alt>
            <Text style={[typography.bodyBold, { color: colors.danger }]}>
              Saved data was corrupted
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4, marginBottom: spacing.sm }]}>
              A safe empty state has been loaded. You can reset stored data to clear corrupted entries.
            </Text>
            <DangerButton title="Reset data" onPress={resetAllData} />
          </Card>
        </View>
      ) : null}

      {trips.length === 0 ? (
        <EmptyState
          icon="airplane-outline"
          title="No trips yet"
          subtitle="Search a destination to plan your next trip, packing list, and budget."
          actionLabel="Add a trip"
          onAction={openNewTripSearch}
        />
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 96 }}
          renderItem={({ item }) => (
            <TripCard
              trip={item}
              tripTypes={tripTypes}
              onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
              onLongPress={() => handleLongPress(item)}
            />
          )}
        />
      )}

      {trips.length > 0 ? (
        <Pressable
          onPress={openNewTripSearch}
          accessibilityRole="button"
          accessibilityLabel="Create new trip"
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.pill,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="add" size={22} color={colors.primaryText} />
          <Text style={[typography.bodyBold, { color: colors.primaryText, marginLeft: 4 }]}>
            New Trip
          </Text>
        </Pressable>
      ) : null}

      <ModalSheet
        visible={newTripModalVisible}
        onClose={() => setNewTripModalVisible(false)}
        title="Where are you going?"
      >
        <CitySearchBox
          onSelectCity={(city) => setSelectedCity(city)}
          placeholder="Search any city (e.g. Ooty, IN)"
        />
        {selectedCity ? (
          <Card alt style={{ marginBottom: spacing.md }}>
            <Text style={[typography.bodyBold, { color: colors.text }]}>
              {selectedCity.name}
              {selectedCity.country ? `, ${selectedCity.country}` : ''}
            </Text>
            <PrimaryButton
              title="Create trip here"
              onPress={() => handleCreateTripHere(selectedCity)}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        ) : null}
        <SecondaryButton
          title="Continue without destination"
          onPress={() => handleCreateTripHere(null)}
        />
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitleWrap: {
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    minHeight: 48,
    elevation: 4,
  },
});
