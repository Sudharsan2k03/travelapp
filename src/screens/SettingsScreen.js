import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import appConfig from '../../app.json';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Input } from '../components/Input';
import { ModalSheet } from '../components/ModalSheet';
import { DangerButton, PrimaryButton, SecondaryButton } from '../components/Button';
import { getTripTypeIcon } from '../constants/tripTypes';
import { getExpenseCategoryIcon } from '../constants/categories';

const APP_VERSION = appConfig?.expo?.version || '3.1.0';

export function SettingsScreen() {
  const { colors, typography, spacing, radius } = useTheme();
  const {
    tripTypes,
    expenseCategories,
    settings,
    updateSettings,
    addTripType,
    updateTripType,
    deleteTripType,
    restoreDefaultTripTypes,
    addExpenseCategory,
    renameExpenseCategory,
    deleteExpenseCategory,
    resetAllData,
  } = useTrips();

  // Trip type modal state
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [typeName, setTypeName] = useState('');
  const [typeRulesText, setTypeRulesText] = useState('');
  const [typeError, setTypeError] = useState('');

  // Expense category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [catError, setCatError] = useState('');

  // Clear all data typed confirmation modal state
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const openAddType = () => {
    setEditingType(null);
    setTypeName('');
    setTypeRulesText('');
    setTypeError('');
    setTypeModalOpen(true);
  };

  const openEditType = (type) => {
    setEditingType(type);
    setTypeName(type.name);
    setTypeRulesText((type.packingTemplate || []).join('\n'));
    setTypeError('');
    setTypeModalOpen(true);
  };

  const handleSaveType = async () => {
    const trimmed = typeName.trim();
    if (!trimmed) {
      setTypeError('Trip type name is required.');
      return;
    }
    const items = typeRulesText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingType) {
      await updateTripType(editingType.id, { name: trimmed, packingTemplate: items });
    } else {
      await addTripType({ name: trimmed, packingTemplate: items });
    }
    setTypeModalOpen(false);
  };

  const handleDeleteType = (type) => {
    if (type.builtinKey === 'other' || type.name === 'Other') return;
    Alert.alert('Delete Trip Type', `Delete "${type.name}"? Existing trips keep their type name.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTripType(type.id) },
    ]);
  };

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

  const handleClearAllStep1 = () => {
    Alert.alert(
      'Clear all data',
      'This will delete all trips, packing lists, expenses, and custom settings from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            setDeleteConfirmText('');
            setClearModalOpen(true);
          },
        },
      ]
    );
  };

  const handleClearAllConfirm = async () => {
    if (deleteConfirmText.trim() !== 'DELETE') return;
    setClearModalOpen(false);
    await resetAllData();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
        <Text style={[typography.title, { color: colors.text, marginBottom: spacing.md }]}>
          Settings
        </Text>

        {/* 1. Default trip type */}
        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Default trip type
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
        </Card>

        {/* 2. Weather units */}
        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Weather units
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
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

        {/* 3. Manage trip types */}
        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Manage trip types
          </Text>
          {tripTypes.map((type) => {
            const iconName = getTripTypeIcon(type);
            const isOther = type.builtinKey === 'other' || type.name === 'Other';
            return (
              <View
                key={type.id}
                style={[
                  styles.listRow,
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
                  <Ionicons
                    name={iconName}
                    size={18}
                    color={colors.primary}
                    style={{ marginRight: spacing.sm }}
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyBold, { color: colors.text }]} numberOfLines={1}>
                    {type.name}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                    {type.packingTemplate?.length
                      ? type.packingTemplate.join(', ')
                      : 'No extra packing items'}
                  </Text>
                </View>
                <Pressable onPress={() => openEditType(type)} hitSlop={8} style={styles.iconBtn}>
                  <Ionicons name="create-outline" size={18} color={colors.primary} />
                </Pressable>
                {!isOther ? (
                  <Pressable onPress={() => handleDeleteType(type)} hitSlop={8} style={styles.iconBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
          <PrimaryButton title="+ Add trip type" onPress={openAddType} style={{ marginTop: spacing.sm }} />
          <SecondaryButton
            title="Restore default types"
            onPress={() =>
              Alert.alert('Restore Defaults', 'Restore all built-in trip types and rules?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Restore', onPress: restoreDefaultTripTypes },
              ])
            }
            style={{ marginTop: spacing.sm }}
          />
        </Card>

        {/* 4. Manage expense categories */}
        <Card style={{ marginBottom: spacing.md }}>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            Manage expense categories
          </Text>
          {expenseCategories.map((cat) => {
            const iconName = getExpenseCategoryIcon(cat);
            const isOther = cat === 'Other';
            return (
              <View
                key={cat}
                style={[
                  styles.listRow,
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
                    <Pressable onPress={() => openRenameCat(cat)} hitSlop={8} style={styles.iconBtn}>
                      <Ionicons name="create-outline" size={18} color={colors.primary} />
                    </Pressable>
                    <Pressable onPress={() => handleDeleteCat(cat)} hitSlop={8} style={styles.iconBtn}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  </>
                ) : null}
              </View>
            );
          })}
          <PrimaryButton title="+ Add category" onPress={openAddCat} style={{ marginTop: spacing.sm }} />
        </Card>

        {/* 5. About */}
        <Card>
          <View style={styles.aboutHeader}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.aboutIcon}
              resizeMode="contain"
            />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={[typography.sectionHeader, { color: colors.text }]}>
                Travel Packing Assistant
              </Text>
              <Text style={[typography.captionBold, { color: colors.primary, marginTop: 2 }]}>
                Version {APP_VERSION}
              </Text>
            </View>
          </View>

          <Text style={[typography.body, { color: colors.text, marginTop: spacing.md }]}>
            Plan your trips with live weather, smart packing lists, destinations, and budget tracking. All your data stays on your phone.
          </Text>

          <View style={[styles.privacyRow, { marginTop: spacing.md }]}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.primary} />
            <Text style={[typography.caption, { color: colors.textMuted, marginLeft: spacing.sm, flex: 1 }]}>
              Your trips and expenses are stored only on this device. Uninstalling the app or clearing app data deletes them.
            </Text>
          </View>

          <Text style={[typography.captionBold, { color: colors.textMuted, marginTop: spacing.md }]}>
            Developer: Sudharsan R
          </Text>

          <View
            style={[
              styles.dangerZone,
              {
                borderColor: colors.danger,
                borderRadius: radius.input,
                padding: spacing.md,
                marginTop: spacing.lg,
              },
            ]}
          >
            <Text style={[typography.captionBold, { color: colors.danger, marginBottom: spacing.sm }]}>
              Danger zone
            </Text>
            <DangerButton title="Clear all data" onPress={handleClearAllStep1} />
          </View>
        </Card>
      </ScrollView>

      {/* Trip Type Bottom Sheet */}
      <ModalSheet
        visible={typeModalOpen}
        onClose={() => setTypeModalOpen(false)}
        title={editingType ? 'Edit Trip Type' : 'Add Trip Type'}
      >
        <Input
          label="Type Name"
          value={typeName}
          onChangeText={(t) => {
            setTypeName(t);
            setTypeError('');
          }}
          placeholder="e.g. Road Trip"
          error={typeError}
        />
        <Input
          label="Packing Items (one per line)"
          value={typeRulesText}
          onChangeText={setTypeRulesText}
          placeholder={'Sunglasses\nCar charger\nSnacks'}
          multiline
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />
        <PrimaryButton title="Save Trip Type" onPress={handleSaveType} />
      </ModalSheet>

      {/* Expense Category Bottom Sheet */}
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

      {/* Clear All Data Typed Confirmation Bottom Sheet */}
      <ModalSheet
        visible={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="Confirm Clear All Data"
      >
        <Text style={[typography.body, { color: colors.text, marginBottom: spacing.md }]}>
          Type DELETE below to permanently erase all trips, packing lists, expenses, and custom settings from this device.
        </Text>
        <Input
          label="Type DELETE to confirm"
          value={deleteConfirmText}
          onChangeText={setDeleteConfirmText}
          placeholder="DELETE"
          autoCapitalize="characters"
        />
        <DangerButton
          title="Permanently Delete All Data"
          onPress={handleClearAllConfirm}
          disabled={deleteConfirmText.trim() !== 'DELETE'}
        />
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
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
  },
  iconBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aboutIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dangerZone: {
    borderWidth: 1,
  },
});
