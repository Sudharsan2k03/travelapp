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
import { WebView } from 'react-native-webview';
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
import { mapWeatherIcon } from '../components/WeatherForecastView';
import { formatDate, formatTemp } from '../utils/format';

function buildLeafletHtml(destinations) {
  const valid = destinations.filter((d) => d.lat !== null && d.lon !== null);
  const markersJson = JSON.stringify(
    valid.map((d, idx) => ({
      lat: d.lat,
      lon: d.lon,
      name: d.name,
      visitDate: d.visitDate ? formatDate(d.visitDate) : '',
      num: idx + 1,
    }))
  );

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: #0F172A; }
    .num-marker {
      background: #38BDF8;
      color: #0F172A;
      border-radius: 50%;
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 13px;
      border: 2px solid #F1F5F9;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    try {
      const points = ${markersJson};
      const map = L.map('map').setView(points.length ? [points[0].lat, points[0].lon] : [20.5937, 78.9629], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© OpenStreetMap'
      }).addTo(map);
      const latlngs = [];
      points.forEach(p => {
        const icon = L.divIcon({
          className: '',
          html: '<div class="num-marker">' + p.num + '</div>',
          iconSize: [26, 26],
          iconAnchor: [13, 13]
        });
        const popup = '<b>' + p.name + '</b>' + (p.visitDate ? '<br/>' + p.visitDate : '');
        L.marker([p.lat, p.lon], { icon }).addTo(map).bindPopup(popup);
        latlngs.push([p.lat, p.lon]);
      });
      if (latlngs.length > 1) {
        L.polyline(latlngs, { color: '#38BDF8', weight: 3 }).addTo(map);
      }
      if (latlngs.length > 0) {
        map.fitBounds(latlngs, { padding: [30, 30], maxZoom: 12 });
      }
    } catch (e) {
      document.body.innerHTML = '<p style="padding:16px;font-family:sans-serif;color:#94A3B8;">Map unavailable offline.</p>';
    }
  </script>
</body>
</html>`;
}

function DestinationCard({
  dest,
  index,
  total,
  units,
  onOpenWeather,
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
        <View style={[styles.orderBadge, { backgroundColor: colors.primarySoft, borderRadius: radius.pill }]}>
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
            style={{ padding: 6, opacity: index === 0 ? 0.3 : 1 }}
            accessibilityLabel="Move up"
          >
            <Ionicons name="chevron-up" size={18} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={onMoveDown}
            disabled={index === total - 1}
            style={{ padding: 6, opacity: index === total - 1 ? 0.3 : 1 }}
            accessibilityLabel="Move down"
          >
            <Ionicons name="chevron-down" size={18} color={colors.text} />
          </Pressable>
          <Pressable onPress={onEdit} style={{ padding: 6 }} accessibilityLabel="Edit destination">
            <Ionicons name="create-outline" size={18} color={colors.primary} />
          </Pressable>
          <Pressable onPress={onDelete} style={{ padding: 6 }} accessibilityLabel="Delete destination">
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={onOpenWeather}
        style={({ pressed }) => [
          styles.forecastBox,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            borderRadius: radius.input,
            padding: spacing.md,
            marginTop: spacing.md,
            opacity: pressed ? 0.85 : 1,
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
            <View style={styles.rowBetween}>
              <View style={styles.rowCenter}>
                <Ionicons name={mapWeatherIcon(data.current.icon)} size={22} color={colors.primary} />
                <Text style={[typography.bodyBold, { color: colors.text, marginLeft: 8 }]}>
                  {formatTemp(data.current.temp, units)}
                </Text>
                <Text
                  style={[typography.caption, { color: colors.textMuted, marginLeft: 8, textTransform: 'capitalize' }]}
                  numberOfLines={1}
                >
                  {data.current.description || data.current.condition}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
            {data.daily?.length ? (
              <View style={[styles.miniDays, { marginTop: spacing.sm }]}>
                {data.daily.slice(0, 5).map((d) => (
                  <View key={d.date} style={styles.miniDayCol}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {d.date.slice(5)}
                    </Text>
                    <Ionicons name={mapWeatherIcon(d.icon)} size={14} color={colors.primary} />
                    <Text style={[typography.captionBold, { color: colors.text }]}>
                      {formatTemp(d.maxTemp, units)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.rowBetween}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Tap to view forecast
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </View>
        )}
      </Pressable>
    </Card>
  );
}

export function DestinationsScreen({ tripId, navigation }) {
  const { colors, typography, spacing, radius } = useTheme();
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

  const [showMap, setShowMap] = useState(false);
  const [mapError, setMapError] = useState(false);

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

  const hasCoords = destinations.some((d) => d.lat !== null && d.lon !== null);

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
              placeholder="Search & add destination (e.g. Munnar, IN)"
            />
            {hasCoords ? (
              <SecondaryButton
                title={showMap ? 'Hide Route Map' : 'Show Route Map'}
                onPress={() => {
                  setMapError(false);
                  setShowMap((prev) => !prev);
                }}
                style={{ marginTop: spacing.xs }}
              />
            ) : null}
            {showMap && hasCoords ? (
              <View
                style={[
                  styles.mapBox,
                  {
                    borderColor: colors.border,
                    borderRadius: radius.card,
                    marginTop: spacing.md,
                  },
                ]}
              >
                {mapError ? (
                  <View style={styles.mapFallback}>
                    <Ionicons name="cloud-offline-outline" size={26} color={colors.textMuted} />
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6, textAlign: 'center' }]}>
                      Map requires an internet connection. Your destination list still works offline.
                    </Text>
                  </View>
                ) : (
                  <WebView
                    source={{ html: buildLeafletHtml(destinations) }}
                    style={{ flex: 1 }}
                    onError={() => setMapError(true)}
                  />
                )}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="map-outline"
            title="No destinations yet"
            subtitle="Search a city above to add it and view its live weather forecast."
          />
        }
        renderItem={({ item, index }) => (
          <DestinationCard
            dest={item}
            index={index}
            total={destinations.length}
            units={settings.weatherUnits}
            onOpenWeather={() =>
              navigation?.navigate('DestinationWeather', { destination: item, tripId })
            }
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
  miniDays: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  miniDayCol: {
    alignItems: 'center',
    gap: 2,
  },
  mapBox: {
    height: 220,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});
