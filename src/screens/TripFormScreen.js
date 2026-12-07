import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { Input } from '../components/Input';
import { Chip } from '../components/Chip';
import { PrimaryButton } from '../components/Button';
import { TRIP_TYPES } from '../constants/tripTypes';
import { formatDate } from '../utils/format';
import { validateTripForm } from '../utils/validation';

export function TripFormScreen({ navigation, route }) {
  const { tripId } = route.params || {};
  const { trips, settings, addTrip, updateTrip } = useTrips();
  const existing = trips.find((t) => t.id === tripId);

  const { colors, typography, spacing, radius } = useTheme();

  const [name, setName] = useState(existing?.name || '');
  const [tripType, setTripType] = useState(
    existing?.tripType || settings.defaultTripType || 'city'
  );
  const [startDate, setStartDate] = useState(
    existing?.startDate ? new Date(existing.startDate) : new Date()
  );
  const [endDate, setEndDate] = useState(
    existing?.endDate
      ? new Date(existing.endDate)
      : new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
  );
  const [budget, setBudget] = useState(existing?.budget ? String(existing.budget) : '');
  const [errors, setErrors] = useState({});
  const [pickerMode, setPickerMode] = useState(null); // 'start' | 'end' | null

  const handleSave = async () => {
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();
    const validation = validateTripForm({ name, startDate: startIso, endDate: endIso, budget });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (existing) {
      await updateTrip(existing.id, {
        name: name.trim(),
        tripType,
        startDate: startIso,
        endDate: endIso,
        budget: Number(budget) || 0,
      });
      navigation.goBack();
    } else {
      const created = await addTrip({
        name,
        tripType,
        startDate: startIso,
        endDate: endIso,
        budget: Number(budget) || 0,
      });
      navigation.replace('TripDetail', { tripId: created.id });
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <Input
          label="Trip Name *"
          placeholder="e.g., Goa Beach Getaway"
          value={name}
          onChangeText={(val) => {
            setName(val);
            if (errors.name) setErrors((e) => ({ ...e, name: undefined }));
          }}
          error={errors.name}
        />

        <Text style={[typography.captionBold, { color: colors.textSecondary, marginBottom: 8 }]}>
          Trip Type
        </Text>
        <View style={[styles.chipsWrap, { marginBottom: spacing.lg }]}>
          {TRIP_TYPES.map((type) => (
            <Chip
              key={type.id}
              label={type.label}
              icon={type.icon}
              selected={tripType === type.id}
              onPress={() => setTripType(type.id)}
            />
          ))}
        </View>

        <View style={[styles.dateRow, { gap: spacing.md, marginBottom: spacing.md }]}>
          <View style={styles.dateCol}>
            <Text style={[typography.captionBold, { color: colors.textSecondary, marginBottom: 6 }]}>
              Start Date
            </Text>
            <Pressable
              onPress={() => setPickerMode('start')}
              accessibilityRole="button"
              style={[
                styles.dateBtn,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: errors.startDate ? colors.danger : colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text }]}>
                {formatDate(startDate.toISOString())}
              </Text>
            </Pressable>
          </View>

          <View style={styles.dateCol}>
            <Text style={[typography.captionBold, { color: colors.textSecondary, marginBottom: 6 }]}>
              End Date
            </Text>
            <Pressable
              onPress={() => setPickerMode('end')}
              accessibilityRole="button"
              style={[
                styles.dateBtn,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: errors.endDate ? colors.danger : colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text }]}>
                {formatDate(endDate.toISOString())}
              </Text>
            </Pressable>
          </View>
        </View>

        {errors.endDate ? (
          <Text style={[typography.caption, { color: colors.danger, marginBottom: spacing.md }]}>
            {errors.endDate}
          </Text>
        ) : null}

        {pickerMode ? (
          <DateTimePicker
            value={pickerMode === 'start' ? startDate : endDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(_, selected) => {
              const mode = pickerMode;
              if (Platform.OS === 'android') setPickerMode(null);
              if (selected) {
                if (mode === 'start') {
                  setStartDate(selected);
                  if (selected > endDate) setEndDate(selected);
                } else {
                  setEndDate(selected);
                }
                setErrors((e) => ({ ...e, endDate: undefined }));
              }
            }}
          />
        ) : null}

        <Input
          label="Budget in INR (Optional)"
          placeholder="e.g., 25000"
          keyboardType="numeric"
          value={budget}
          onChangeText={(val) => {
            setBudget(val);
            if (errors.budget) setErrors((e) => ({ ...e, budget: undefined }));
          }}
          error={errors.budget}
        />

        <PrimaryButton
          title={existing ? 'Save Changes' : 'Create Trip & Generate Packing List'}
          onPress={handleSave}
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dateRow: { flexDirection: 'row' },
  dateCol: { flex: 1 },
  dateBtn: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
});
