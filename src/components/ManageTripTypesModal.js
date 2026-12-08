import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { getTripTypeIcon } from '../constants/tripTypes';
import { ModalSheet } from './ModalSheet';
import { Input } from './Input';
import { PrimaryButton, SecondaryButton } from './Button';

export function ManageTripTypesModal({ visible, onClose, initialMode = 'list', initialType = null }) {
  const { colors, typography, spacing, radius } = useTheme();
  const {
    tripTypes,
    addTripType,
    updateTripType,
    deleteTripType,
    restoreDefaultTripTypes,
  } = useTrips();

  const [editing, setEditing] = useState(initialType);
  const [name, setName] = useState(initialType?.name || '');
  const [rulesText, setRulesText] = useState(
    initialType?.packingTemplate?.join('\n') || ''
  );
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(initialMode !== 'list');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setRulesText('');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (type) => {
    setEditing(type);
    setName(type.name);
    setRulesText((type.packingTemplate || []).join('\n'));
    setError('');
    setFormOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Trip type name is required.');
      return;
    }
    const items = rulesText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (editing) {
      await updateTripType(editing.id, { name: trimmed, packingTemplate: items });
    } else {
      await addTripType({ name: trimmed, packingTemplate: items });
    }
    setFormOpen(false);
    if (initialMode !== 'list') {
      onClose();
    }
  };

  const handleDelete = (type) => {
    if (type.builtinKey === 'other' || type.name === 'Other') return;
    Alert.alert('Delete Trip Type', `Delete "${type.name}"? Existing trips keep their type name.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteTripType(type.id),
      },
    ]);
  };

  return (
    <ModalSheet
      visible={visible}
      onClose={onClose}
      title={formOpen ? (editing ? 'Edit Trip Type' : 'New Trip Type') : 'Manage Trip Types'}
    >
      {formOpen ? (
        <View>
          <Input
            label="Type Name"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError('');
            }}
            placeholder="e.g. Road Trip"
            error={error}
          />
          <Input
            label="Packing Items (one per line or comma-separated)"
            value={rulesText}
            onChangeText={setRulesText}
            placeholder={'Sunglasses\nCar charger\nSnacks'}
            multiline
            style={{ minHeight: 96, textAlignVertical: 'top' }}
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            <SecondaryButton
              title="Cancel"
              onPress={() => {
                if (initialMode !== 'list') {
                  onClose();
                } else {
                  setFormOpen(false);
                }
              }}
              style={{ flex: 1 }}
            />
            <PrimaryButton title="Save" onPress={handleSave} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <View>
          {tripTypes.map((type) => {
            const iconName = getTripTypeIcon(type);
            const isOther = type.builtinKey === 'other' || type.name === 'Other';
            return (
              <View
                key={type.id}
                style={[
                  styles.row,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    padding: spacing.md,
                    marginBottom: spacing.sm,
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
                <Pressable onPress={() => openEdit(type)} hitSlop={8} style={styles.iconBtn}>
                  <Ionicons name="create-outline" size={18} color={colors.primary} />
                </Pressable>
                {!isOther ? (
                  <Pressable onPress={() => handleDelete(type)} hitSlop={8} style={styles.iconBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}

          <PrimaryButton title="+ Add Trip Type" onPress={openAdd} style={{ marginTop: spacing.sm }} />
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
        </View>
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  row: {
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
});
