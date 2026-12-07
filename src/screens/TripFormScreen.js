import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Screen } from '../components/Screen';
import { Input } from '../components/Input';
import { Chip } from '../components/Chip';
import { DateField } from '../components/DateField';
import { PrimaryButton } from '../components/Button';
import { SectionHeader } from '../components/SectionHeader';
import { Card } from '../components/Card';
import { ManageTripTypesModal } from '../components/ManageTripTypesModal';
import { getTripTypeIcon } from '../constants/tripTypes';
import { validateTripForm } from '../utils/validation';

export function TripFormScreen({ navigation, route }) {
  const { tripId, initialDestination } = route.params || {};
  const { trips, tripTypes, settings, addTrip, updateTrip } = useTrips();
  const existing = trips.find((t) => t.id === tripId);

  const { colors, typography, spacing } = useTheme();

  const initialType =
    tripTypes.find((t) => t.name === existing?.tripTypeName) ||
    tripTypes.find((t) => t.id === settings.defaultTripTypeId) ||
    tripTypes[0];

  const [name, setName] = useState(
    existing?.name || (initialDestination ? `${initialDestination.name} Trip` : '')
  );
  const [selectedTypeId, setSelectedTypeId] = useState(initialType?.id || '');
  const [startDate, setStartDate] = useState(
    existing?.startDate ? new Date(existing.startDate) : new Date()
  );
  const [endDate, setEndDate] = useState(
    existing?.endDate
      ? new Date(existing.endDate)
      : new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
  );
  const [budget, setBudget] = useState(
    existing?.budget !== null && existing?.budget !== undefined ? String(existing.budget) : ''
  );
  const [errors, setErrors] = useState({});
  const [manageTypesOpen, setManageTypesOpen] = useState(false);

  const handleSave = async () => {
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();
    const validation = validateTripForm({ name, startDate: startIso, endDate: endIso, budget });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const chosenType = tripTypes.find((t) => t.id === selectedTypeId) || tripTypes[0];
    const numericBudget =
      budget.trim() !== '' && Number(budget) > 0 ? Number(budget) : null;

    if (existing) {
      await updateTrip(existing.id, {
        name: name.trim(),
        tripTypeName: chosenType?.name || existing.tripTypeName,
        startDate: startIso,
        endDate: endIso,
        budget: numericBudget,
      });
      navigation.goBack();
    } else {
      const created = await addTrip({
        name,
        tripTypeId: chosenType?.id,
        tripTypeName: chosenType?.name,
        startDate: startIso,
        endDate: endIso,
        budget: numericBudget,
        initialDestination: initialDestination || null,
      });
      navigation.replace('TripDetail', { tripId: created.id });
    }
  };

  return (
    <Screen safe={false}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {initialDestination && !existing ? (
          <Card alt style={{ marginBottom: spacing.md }}>
            <Text style={[typography.captionBold, { color: colors.primary }]}>
              Starting Destination
            </Text>
            <Text style={[typography.bodyBold, { color: colors.text, marginTop: 2 }]}>
              {initialDestination.name}
              {initialDestination.country ? `, ${initialDestination.country}` : ''}
            </Text>
          </Card>
        ) : null}

        <Input
          label="Trip Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="e.g. Ooty Weekend"
          error={errors.name}
        />

        <SectionHeader
          title="Trip Type"
          actionLabel="Manage types"
          onAction={() => setManageTypesOpen(true)}
          style={{ marginTop: spacing.xs }}
        />
        <View style={[styles.chipWrap, { marginBottom: spacing.md }]}>
          {tripTypes.map((type) => (
            <Chip
              key={type.id}
              label={type.name}
              icon={getTripTypeIcon(type)}
              selected={selectedTypeId === type.id}
              onPress={() => setSelectedTypeId(type.id)}
            />
          ))}
        </View>

        <DateField
          label="Start Date"
          value={startDate}
          error={errors.startDate}
          onChange={(d) => {
            setStartDate(d);
            if (d > endDate) {
              setEndDate(d);
            }
            setErrors((prev) => ({ ...prev, startDate: undefined, endDate: undefined }));
          }}
        />

        <DateField
          label="End Date"
          value={endDate}
          minimumDate={startDate}
          error={errors.endDate}
          onChange={(d) => {
            setEndDate(d);
            setErrors((prev) => ({ ...prev, endDate: undefined }));
          }}
        />

        <Input
          label="Total Budget in INR (optional)"
          value={budget}
          onChangeText={(t) => {
            setBudget(t);
            setErrors((prev) => ({ ...prev, budget: undefined }));
          }}
          placeholder="e.g. 25000"
          keyboardType="numeric"
          error={errors.budget}
        />

        <PrimaryButton
          title={existing ? 'Save Changes' : 'Create Trip'}
          onPress={handleSave}
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>

      <ManageTripTypesModal
        visible={manageTypesOpen}
        onClose={() => setManageTypesOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
