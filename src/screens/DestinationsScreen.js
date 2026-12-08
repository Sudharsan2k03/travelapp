import React, { useMemo, useState } from 'react';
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
import { useWeather } from '../hooks/useWeather';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { DateField } from '../components/DateField';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { ModalSheet } from '../components/ModalSheet';
import { EmptyState } from '../components/EmptyState';
import { CitySearchBox } from '../components/CitySearchBox';
import { ForecastRow, getWeatherIconProps } from '../components/ForecastRow';
import { formatDate, formatTemp } from '../utils/format';

function DestinationCard({
  dest,
  index,
  total,
  units,
  onMoveUp,
  onMoveDown,
  onEdit,
  onDelete,
}) {
  const { colors, typography, spacing, radius } = useTheme();
  const { data, loading } = useWeather(dest);

  return (
    <Card style={{ marginBottom: spacing.md }}>
      <View style={styles.destHeader}>
        <View
          style={[
            styles.orderBadge,
            { backgroundColor: colors.primarySoft, borderRadius: radius.pill },
          ]}
        >
          <Text style={[typography.captionBold, { color: colors.primary }]}>{index + 1}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={[typography.sectionHeader, { color: colors.text }]} numberOfLines={1}>
            {dest.name}
            {dest.country ? `, ${dest.country}` : ''}
          </Text>
          {dest.visitDate ? (
            <Text style={[typography.caption, { color: colors.primary }]}>
              Visit: {formatDate(dest.visitDate)}
            </Text>
          ) : null}
          {dest.notes ? (
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={2}>
              {dest.notes}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={onMoveUp}
            disabled={index === 0}
            style={[styles.iconBtn, { opacity: index === 0 ? 0.3 : 1 }]}
            accessibilityLabel="Move up"
          >
            <Ionicons name="chevron-up" size={18} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={onMoveDown}
            disabled={index === total - 1}
            style={[styles.iconBtn, { opacity: index === total - 1 ? 0.3 : 1 }]}
            accessibilityLabel="Move down"
          >
            <Ionicons name="chevron-down" size={18} color={colors.text} />
          </Pressable>
          <Pressable onPress={onEdit} style={styles.iconBtn} accessibilityLabel="Edit destination">
            <Ionicons name="create-outline" size={18} color={colors.primary} />
          </Pressable>
          <Pressable onPress={onDelete} style={styles.iconBtn} accessibilityLabel="Delete destination">
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.forecastBox,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            borderRadius: radius.input,
            padding: spacing.md,
            marginTop: spacing.md,
          },
        ]}
      >
        {loading && !data ? (
          <View style={styles.rowCenter}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[typography.caption, { color: colors.textMuted, marginLeft: spacing.sm }]}>
              Loading forecast...
            </Text>
          </View>
        ) : data?.current ? (
          <View>
            <View style={[styles.rowBetween, { marginBottom: data.daily?.length ? spacing.sm : 0 }]}>
              <View style={styles.rowCenter}>
                <Ionicons
                  name={getWeatherIconProps(data.current.icon, data.current.description || data.current.condition).name}
                  size={22}
                  color={getWeatherIconProps(data.current.icon, data.current.description || data.current.condition).color}
                />
                <Text style={[typography.sectionHeader, { color: colors.text, marginLeft: 8 }]}>
                  {formatTemp(data.current.temp, units)}
                </Text>
              </View>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textMuted, textTransform: 'capitalize', flex: 1, textAlign: 'right', marginLeft: 8 },
                ]}
                numberOfLines={1}
              >
                {data.current.description || data.current.condition}
              </Text>
            </View>

            {data.daily?.length ? (
              <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.xs }}>
                {data.daily.map((day, idx) => (
                  <ForecastRow
                    key={day.date}
                    day={day}
                    units={units}
                    showBorder={idx < data.daily.length - 1}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {data?.error || 'Weather unavailable right now.'}
          </Text>
        )}
      </View>
    </Card>
  );
}

export function DestinationsScreen({ tripId }) {
  const { colors, spacing } = useTheme();
  const {
    trips,
    settings,
    addDestination,
    updateDestination,
    deleteDestination,
    reorderDestinations,
  } = useTrips();

  const trip = trips.find((t) => t.id === tripId);
  const destinations = useMemo(
    () => [...(trip?.destinations || [])].sort((a, b) => a.order - b.order),
    [trip?.destinations]
  );

  const [editModal, setEditModal] = useState(false);
  const [editingDest, setEditingDest] = useState(null);
  const [notes, setNotes] = useState('');
  const [visitDate, setVisitDate] = useState(new Date());
  const [hasVisitDate, setHasVisitDate] = useState(false);

  const handleSelectCity = async (city) => {
    const res = await addDestination(tripId, city);
    if (!res.added) {
      Alert.alert('Duplicate Destination', res.reason || 'Already in this trip.');
    }
  };

  const openEdit = (dest) => {
    setEditingDest(dest);
    setNotes(dest.notes || '');
    setHasVisitDate(Boolean(dest.visitDate));
    setVisitDate(dest.visitDate ? new Date(dest.visitDate) : new Date());
    setEditModal(true);
  };

  const saveEdit = async () => {
    if (!editingDest) return;
    await updateDestination(tripId, editingDest.id, {
      notes: notes.trim(),
      visitDate: hasVisitDate ? visitDate.toISOString() : null,
    });
    setEditModal(false);
  };

  const confirmDelete = (dest) => {
    Alert.alert('Delete Destination', `Remove "${dest.name}" from this trip?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDestination(tripId, dest.id) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={destinations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.md }}>
            <CitySearchBox
              onSelectCity={handleSelectCity}
              placeholder="Search and add destination (e.g. Munnar, IN)"
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="location-outline"
            title="No destinations yet"
            subtitle="Search a city above to add it and view its live 5-day forecast."
          />
        }
        renderItem={({ item, index }) => (
          <DestinationCard
            dest={item}
            index={index}
            total={destinations.length}
            units={settings.weatherUnits}
            onMoveUp={() => reorderDestinations(tripId, item.id, 'up')}
            onMoveDown={() => reorderDestinations(tripId, item.id, 'down')}
            onEdit={() => openEdit(item)}
            onDelete={() => confirmDelete(item)}
          />
        )}
      />

      <ModalSheet
        visible={editModal}
        onClose={() => setEditModal(false)}
        title={`Edit ${editingDest?.name || 'Destination'}`}
      >
        <Input
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Hotel, train details, places to visit..."
          multiline
        />
        <View style={{ marginBottom: spacing.md }}>
          <SecondaryButton
            title={hasVisitDate ? 'Clear Visit Date' : 'Set Visit Date'}
            onPress={() => setHasVisitDate((prev) => !prev)}
            style={{ marginBottom: spacing.sm }}
          />
          {hasVisitDate ? (
            <DateField
              label="Visit Date"
              value={visitDate}
              onChange={(d) => setVisitDate(d)}
            />
          ) : null}
        </View>
        <PrimaryButton title="Save Changes" onPress={saveEdit} />
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  destHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderBadge: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    minWidth: 36,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forecastBox: {
    borderWidth: 1,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
