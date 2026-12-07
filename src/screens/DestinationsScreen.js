import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { geocodeDestination } from '../services/geocoding';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { PrimaryButton } from '../components/Button';
import { ModalSheet } from '../components/ModalSheet';
import { EmptyState } from '../components/EmptyState';

function buildLeafletHtml(destinations) {
  const valid = destinations.filter((d) => d.lat !== null && d.lon !== null);
  const markersJson = JSON.stringify(
    valid.map((d, idx) => ({
      lat: d.lat,
      lon: d.lon,
      name: d.name,
      visitDate: d.visitDate || '',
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
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
    .num-marker {
      background: #0EA5E9;
      color: #fff;
      border-radius: 50%;
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 13px;
      border: 2px solid #fff;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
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
        attribution: '© OpenStreetMap contributors'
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
        L.polyline(latlngs, { color: '#0EA5E9', weight: 3 }).addTo(map);
      }
      if (latlngs.length > 0) {
        map.fitBounds(latlngs, { padding: [30, 30], maxZoom: 12 });
      }
    } catch (e) {
      document.body.innerHTML = '<p style="padding:16px;font-family:sans-serif;">Map unavailable offline.</p>';
    }
  </script>
</body>
</html>`;
}

export function DestinationsScreen({ tripId }) {
  const { colors, typography, spacing, radius } = useTheme();
  const { trips, addDestination, updateDestination, deleteDestination, moveDestination } = useTrips();

  const trip = trips.find((t) => t.id === tripId);
  const destinations = useMemo(
    () => [...(trip?.destinations || [])].sort((a, b) => a.order - b.order),
    [trip?.destinations]
  );

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [mapError, setMapError] = useState(false);

  const [editingDest, setEditingDest] = useState(null);
  const [notesInput, setNotesInput] = useState('');

  const handleAdd = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Enter a city or destination name.');
      return;
    }
    if (destinations.some((d) => d.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('This destination is already in your trip.');
      return;
    }

    setSearching(true);
    setError('');
    const geo = await geocodeDestination(trimmed);
    setSearching(false);

    if (geo.found) {
      await addDestination(tripId, {
        name: geo.name,
        lat: geo.lat,
        lon: geo.lon,
        country: geo.country,
      });
      setQuery('');
    } else if (geo.error === 'MISSING_API_KEY') {
      // Allow adding without coordinates if API key is missing
      await addDestination(tripId, { name: trimmed, lat: null, lon: null, country: '' });
      setQuery('');
    } else {
      setError(geo.error || 'City not found, try "City, Country"');
    }
  };

  const confirmDelete = (dest) => {
    Alert.alert('Remove Destination', `Remove "${dest.name}" from this trip?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteDestination(tripId, dest.id) },
    ]);
  };

  const mapHtml = useMemo(() => buildLeafletHtml(destinations), [destinations]);

  if (!trip) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={destinations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32 }}
        ListHeaderComponent={
          <>
            <Card style={{ marginBottom: spacing.md }}>
              <Input
                label="Add Destination"
                placeholder="e.g., Manali, IN"
                value={query}
                onChangeText={(v) => {
                  setQuery(v);
                  if (error) setError('');
                }}
                error={error}
              />
              <PrimaryButton
                title="Add Destination"
                icon="location-outline"
                loading={searching}
                onPress={handleAdd}
              />
            </Card>

            {destinations.some((d) => d.lat !== null && d.lon !== null) ? (
              <Card style={{ padding: 0, overflow: 'hidden', marginBottom: spacing.md }}>
                {mapError ? (
                  <View style={styles.mapFallback}>
                    <Ionicons name="map-outline" size={32} color={colors.textMuted} />
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 8 }]}>
                      Map unavailable offline. Your destination list below still works.
                    </Text>
                  </View>
                ) : (
                  <View style={{ height: 220 }}>
                    <WebView
                      source={{ html: mapHtml }}
                      style={{ flex: 1 }}
                      onError={() => setMapError(true)}
                      javaScriptEnabled
                    />
                  </View>
                )}
              </Card>
            ) : null}
          </>
        }
        renderItem={({ item, index }) => (
          <Card style={{ marginBottom: spacing.sm, padding: spacing.md }}>
            <View style={styles.destRow}>
              <View
                style={[
                  styles.numBadge,
                  { backgroundColor: colors.primary, borderRadius: radius.full },
                ]}
              >
                <Text style={[typography.captionBold, { color: colors.white }]}>{index + 1}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[typography.bodyBold, { color: colors.text }]} numberOfLines={1}>
                  {item.name}
                  {item.country ? `, ${item.country}` : ''}
                </Text>
                {item.notes ? (
                  <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                    {item.notes}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => moveDestination(tripId, item.id, 'up')}
                disabled={index === 0}
                accessibilityLabel="Move up"
                style={[styles.iconBtn, { opacity: index === 0 ? 0.3 : 1 }]}
              >
                <Ionicons name="chevron-up" size={20} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => moveDestination(tripId, item.id, 'down')}
                disabled={index === destinations.length - 1}
                accessibilityLabel="Move down"
                style={[styles.iconBtn, { opacity: index === destinations.length - 1 ? 0.3 : 1 }]}
              >
                <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => {
                  setEditingDest(item);
                  setNotesInput(item.notes || '');
                }}
                accessibilityLabel="Edit notes"
                style={styles.iconBtn}
              >
                <Ionicons name="create-outline" size={18} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => confirmDelete(item)}
                accessibilityLabel="Delete destination"
                style={styles.iconBtn}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="map-outline"
            title="No destinations yet"
            subtitle="Add cities or stops to build your route and view them on the map."
          />
        }
      />

      <ModalSheet
        visible={Boolean(editingDest)}
        onClose={() => setEditingDest(null)}
        title={`Notes: ${editingDest?.name || ''}`}
      >
        <Input
          label="Notes"
          placeholder="Hotel address, places to visit..."
          multiline
          value={notesInput}
          onChangeText={setNotesInput}
        />
        <PrimaryButton
          title="Save Notes"
          onPress={async () => {
            if (editingDest) {
              await updateDestination(tripId, editingDest.id, { notes: notesInput.trim() });
              setEditingDest(null);
            }
          }}
        />
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapFallback: { height: 180, alignItems: 'center', justifyContent: 'center', padding: 16 },
  destRow: { flexDirection: 'row', alignItems: 'center' },
  numBadge: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
