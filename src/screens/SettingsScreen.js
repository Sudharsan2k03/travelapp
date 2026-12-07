import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { TRIP_TYPES } from '../constants/tripTypes';
import { exportBackup, pickAndValidateBackup } from '../services/backup';

const THEME_OPTIONS = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export function SettingsScreen() {
  const { colors, typography, spacing } = useTheme();
  const { trips, settings, updateSettings, restoreBackup, resetAllData } = useTrips();
  const [busy, setBusy] = useState(false);

  const appVersion = Constants.expoConfig?.version || '2.0.0';

  const handleExport = async () => {
    setBusy(true);
    const res = await exportBackup({ trips, settings });
    setBusy(false);
    if (!res.success && res.error) {
      Alert.alert('Export Failed', res.error);
    }
  };

  const handleImport = async () => {
    setBusy(true);
    const res = await pickAndValidateBackup();
    setBusy(false);

    if (res.cancelled) return;
    if (!res.valid) {
      Alert.alert('Invalid Backup', res.error || 'Could not import the selected file.');
      return;
    }

    Alert.alert(
      'Restore Backup',
      `Import ${res.trips.length} trip(s)? This will replace your current trips and settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: () => restoreBackup({ trips: res.trips, settings: res.settings }),
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Data',
      'Are you sure you want to delete all trips, packing lists, expenses, and settings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'This action is permanent and cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete Everything', style: 'destructive', onPress: resetAllData },
              ]
            );
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 32 }}>
        <Text style={[typography.h1, { color: colors.text }]}>Settings</Text>

        <Card>
          <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
            Appearance
          </Text>
          <View style={styles.chipsRow}>
            {THEME_OPTIONS.map((opt) => (
              <Chip
                key={opt.id}
                label={opt.label}
                selected={settings.theme === opt.id}
                onPress={() => updateSettings({ theme: opt.id })}
              />
            ))}
          </View>
        </Card>

        <Card>
          <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
            Weather Units
          </Text>
          <View style={styles.chipsRow}>
            <Chip
              label="Celsius (°C)"
              selected={settings.weatherUnits === 'metric'}
              onPress={() => updateSettings({ weatherUnits: 'metric' })}
            />
            <Chip
              label="Fahrenheit (°F)"
              selected={settings.weatherUnits === 'imperial'}
              onPress={() => updateSettings({ weatherUnits: 'imperial' })}
            />
          </View>
        </Card>

        <Card>
          <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
            Default Trip Type
          </Text>
          <View style={styles.chipsRow}>
            {TRIP_TYPES.map((type) => (
              <Chip
                key={type.id}
                label={type.label}
                icon={type.icon}
                selected={settings.defaultTripType === type.id}
                onPress={() => updateSettings({ defaultTripType: type.id })}
              />
            ))}
          </View>
        </Card>

        <Card>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[typography.bodyBold, { color: colors.text }]}>Haptic Feedback</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Subtle vibration on key actions
              </Text>
            </View>
            <Switch
              value={Boolean(settings.hapticsEnabled)}
              onValueChange={(val) => updateSettings({ hapticsEnabled: val })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
        </Card>

        <Card>
          <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
            Backup & Restore
          </Text>
          <View style={{ gap: spacing.sm }}>
            <SecondaryButton
              title="Export Trips to JSON"
              icon="download-outline"
              disabled={busy}
              onPress={handleExport}
            />
            <SecondaryButton
              title="Import Trips from JSON"
              icon="push-outline"
              disabled={busy}
              onPress={handleImport}
            />
          </View>
        </Card>

        <Card>
          <Text style={[typography.bodyBold, { color: colors.danger, marginBottom: spacing.sm }]}>
            Danger Zone
          </Text>
          <PrimaryButton
            title="Clear All Data"
            variant="danger"
            icon="trash-outline"
            onPress={handleClearAll}
          />
        </Card>

        <Card>
          <Text style={[typography.bodyBold, { color: colors.text }]}>About</Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
            Travel Packing Assistant v{appVersion}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
            All your trips, packing lists, and expenses are stored locally on this device only.
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
