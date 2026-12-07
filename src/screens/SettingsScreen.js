import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Input } from '../components/Input';
import { ModalSheet } from '../components/ModalSheet';
import { DangerButton, PrimaryButton, SecondaryButton } from '../components/Button';
import { ManageTripTypesModal } from '../components/ManageTripTypesModal';
import { getTripTypeIcon } from '../constants/tripTypes';
import { getExpenseCategoryIcon } from '../constants/categories';

export function SettingsScreen() {
  const { colors, typography, spacing, radius } = useTheme();
  const {
    tripTypes,
    expenseCategories,
    settings,
    updateSettings,
    addExpenseCategory,
    renameExpenseCategory,
    deleteExpenseCategory,
    resetAllData,
  } = useTrips();

  const [tripTypesModalOpen, setTripTypesModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [catError, setCatError] = useState('');

  const openAddCat = () => {
    setEditingCat(null);
    setCatName('');
    setCatError('');
    setCatModalOpen(true);
  };

  const openRenameCat = (cat) => {
    if (cat === 'Other') return;
    setEditingCat(cat);
    setCatName(cat);
    setCatError('');
    setCatModalOpen(true);
  };

  const handleSaveCat = async () => {
    const trimmed = catName.trim();
    if (!trimmed) {
      setCatError('Category name is required.');
      return;
    }
    const ok = editingCat
      ? await renameExpenseCategory(editingCat, trimmed)
      : await addExpenseCategory(trimmed);
    if (!ok) {
      setCatError('Category already exists or cannot be saved.');
      return;
    }
    setCatModalOpen(false);
  };

  const handleDeleteCat = (cat) => {
    if (cat === 'Other') return;
    Alert.alert(
      'Delete Category',
      `Delete "${cat}"? Any existing expenses in "${cat}" will be moved to "Other".`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteExpenseCategory(cat) },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all trips, packing lists, expenses, and custom settings from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () =>
            Alert.alert(
              'Final Confirmation',
              'Are you completely sure? This cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete Everything', style: 'destructive', onPress: resetAllData },
              ]
            ),
        },
      ]
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
        <Text style={[typography.title, { color: colors.text, marginBottom: spacing.md }]}>
          Settings
        </Text>

        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Default Trip Type
          </Text>
          <View style={styles.chipWrap}>
            {tripTypes.map((type) => (
              <Chip
                key={type.id}
                label={type.name}
                icon={getTripTypeIcon(type)}
                selected={settings.defaultTripTypeId === type.id}
                onPress={() => updateSettings({ defaultTripTypeId: type.id })}
              />
            ))}
          </View>
          <SecondaryButton
            title="Manage Trip Types"
            onPress={() => setTripTypesModalOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Weather Units
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Chip
              label="Celsius (°C, km/h)"
              selected={settings.weatherUnits === 'metric'}
              onPress={() => updateSettings({ weatherUnits: 'metric' })}
            />
            <Chip
              label="Fahrenheit (°F, mph)"
              selected={settings.weatherUnits === 'imperial'}
              onPress={() => updateSettings({ weatherUnits: 'imperial' })}
            />
          </View>
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Expense Categories
          </Text>
          {expenseCategories.map((cat) => {
            const iconName = getExpenseCategoryIcon(cat);
            const isOther = cat === 'Other';
            return (
              <View
                key={cat}
                style={[
                  styles.catRow,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    padding: spacing.md,
                    marginBottom: spacing.xs,
                  },
                ]}
              >
                {iconName ? (
                  <Ionicons name={iconName} size={18} color={colors.primary} style={{ marginRight: 8 }} />
                ) : null}
                <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{cat}</Text>
                {!isOther ? (
                  <>
                    <Pressable onPress={() => openRenameCat(cat)} hitSlop={8} style={{ padding: 4 }}>
                      <Ionicons name="create-outline" size={18} color={colors.primary} />
                    </Pressable>
                    <Pressable onPress={() => handleDeleteCat(cat)} hitSlop={8} style={{ padding: 4 }}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  </>
                ) : null}
              </View>
            );
          })}
          <PrimaryButton title="+ Add Category" onPress={openAddCat} style={{ marginTop: spacing.sm }} />
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.xs }]}>
            About
          </Text>
          <Text style={[typography.body, { color: colors.text }]}>
            Travel Packing Assistant · Version 3.0.0
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
            All trips, packing lists, and expenses are stored only on this device.
          </Text>
        </Card>

        <DangerButton title="Clear All Data" onPress={handleClearAll} />
      </ScrollView>

      <ManageTripTypesModal
        visible={tripTypesModalOpen}
        onClose={() => setTripTypesModalOpen(false)}
      />

      <ModalSheet
        visible={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Rename Category' : 'Add Expense Category'}
      >
        <Input
          label="Category Name"
          value={catName}
          onChangeText={(t) => {
            setCatName(t);
            setCatError('');
          }}
          placeholder="e.g. Souvenirs"
          error={catError}
        />
        <PrimaryButton title="Save Category" onPress={handleSaveCat} />
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
});
