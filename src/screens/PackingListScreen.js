import React, { useMemo, useState } from 'react';
import { Alert, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/ProgressBar';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { ModalSheet } from '../components/ModalSheet';
import { Input } from '../components/Input';
import { Chip } from '../components/Chip';
import { EmptyState } from '../components/EmptyState';
import { PACKING_CATEGORIES } from '../constants/categories';

export function PackingListScreen({ tripId }) {
  const { colors, typography, spacing, radius } = useTheme();
  const {
    trips,
    addPackItem,
    togglePackItem,
    updatePackItem,
    deletePackItem,
    regeneratePacking,
  } = useTrips();

  const trip = trips.find((t) => t.id === tripId);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemText, setItemText] = useState('');
  const [itemCategory, setItemCategory] = useState('Misc');
  const [error, setError] = useState('');
  const [regenerating, setRegenerating] = useState(false);

  const items = trip?.packingItems || [];
  const checkedCount = useMemo(() => items.filter((i) => i.checked).length, [items]);
  const progress = items.length > 0 ? checkedCount / items.length : 0;

  const sections = useMemo(() => {
    const grouped = new Map();
    for (const cat of PACKING_CATEGORIES) {
      grouped.set(cat, []);
    }
    for (const item of items) {
      const cat = PACKING_CATEGORIES.includes(item.category) ? item.category : 'Misc';
      grouped.get(cat).push(item);
    }
    return Array.from(grouped.entries())
      .filter(([, data]) => data.length > 0)
      .map(([title, data]) => ({ title, data }));
  }, [items]);

  const openAddModal = () => {
    setEditingItem(null);
    setItemText('');
    setItemCategory('Misc');
    setError('');
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setItemText(item.text);
    setItemCategory(item.category || 'Misc');
    setError('');
    setModalVisible(true);
  };

  const handleSaveItem = async () => {
    if (!itemText.trim()) {
      setError('Item name is required.');
      return;
    }
    if (editingItem) {
      await updatePackItem(tripId, editingItem.id, {
        text: itemText.trim(),
        category: itemCategory,
      });
    } else {
      await addPackItem(tripId, { text: itemText, category: itemCategory });
    }
    setModalVisible(false);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await regeneratePacking(tripId);
    } finally {
      setRegenerating(false);
    }
  };

  const confirmDelete = (item) => {
    Alert.alert('Delete Item', `Remove "${item.text}" from your packing list?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deletePackItem(tripId, item.id) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
        <Card>
          <View style={styles.progressHeader}>
            <Text style={[typography.sectionHeader, { color: colors.text }]}>Packing Progress</Text>
            <Text style={[typography.bodyBold, { color: colors.primary }]}>
              {checkedCount} / {items.length}
            </Text>
          </View>
          <ProgressBar progress={progress} color={colors.primary} style={{ marginTop: spacing.sm }} />
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <PrimaryButton title="+ Add Item" onPress={openAddModal} style={{ flex: 1 }} />
            <SecondaryButton
              title="Regenerate"
              onPress={handleRegenerate}
              loading={regenerating}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      </View>

      {sections.length === 0 ? (
        <EmptyState
          icon="checkbox-outline"
          title="Packing list is empty"
          subtitle="Add items manually or tap Regenerate to build suggestions."
          actionLabel="+ Add Item"
          onAction={openAddModal}
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 32 }}
          renderSectionHeader={({ section: { title } }) => (
            <Text
              style={[
                typography.captionBold,
                {
                  color: colors.primary,
                  marginTop: spacing.md,
                  marginBottom: spacing.xs,
                  textTransform: 'uppercase',
                },
              ]}
            >
              {title}
            </Text>
          )}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => togglePackItem(tripId, item.id)}
              onLongPress={() => openEditModal(item)}
              style={({ pressed }) => [
                styles.itemRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                  padding: spacing.md,
                  marginBottom: spacing.xs,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Ionicons
                name={item.checked ? 'checkbox' : 'square-outline'}
                size={22}
                color={item.checked ? colors.success : colors.textMuted}
              />
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text
                  style={[
                    typography.body,
                    {
                      color: item.checked ? colors.textMuted : colors.text,
                      textDecorationLine: item.checked ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {item.text}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {item.source === 'manual' ? 'Manual' : item.sourceLabel || 'Auto'}
                </Text>
              </View>
              <Pressable onPress={() => openEditModal(item)} hitSlop={8} style={{ padding: 4 }}>
                <Ionicons name="create-outline" size={18} color={colors.textMuted} />
              </Pressable>
              <Pressable onPress={() => confirmDelete(item)} hitSlop={8} style={{ padding: 4 }}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </Pressable>
          )}
        />
      )}

      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingItem ? 'Edit Packing Item' : 'Add Packing Item'}
      >
        <Input
          label="Item Name"
          value={itemText}
          onChangeText={(t) => {
            setItemText(t);
            setError('');
          }}
          placeholder="e.g. Power adapter"
          error={error}
        />
        <Text style={[typography.captionBold, { color: colors.textMuted, marginBottom: spacing.xs }]}>
          Category
        </Text>
        <View style={[styles.chipWrap, { marginBottom: spacing.lg }]}>
          {PACKING_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={itemCategory === cat}
              onPress={() => setItemCategory(cat)}
            />
          ))}
        </View>
        <PrimaryButton title="Save Item" onPress={handleSaveItem} />
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
