import React, { useMemo, useState } from 'react';
import { Alert, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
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
  const { trips, addPackItem, togglePackItem, updatePackItem, deletePackItem, regeneratePackItems } =
    useTrips();

  const trip = trips.find((t) => t.id === tripId);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemText, setItemText] = useState('');
  const [itemCategory, setItemCategory] = useState('Misc');
  const [error, setError] = useState('');
  const [weatherNote, setWeatherNote] = useState('');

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
    const { weatherAvailable } = await regeneratePackItems(tripId, null);
    if (!weatherAvailable) {
      setWeatherNote('Weather not available, add weather items manually.');
    } else {
      setWeatherNote('');
    }
  };

  const confirmDelete = (item) => {
    Alert.alert('Delete Item', `Remove "${item.text}" from your packing list?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deletePackItem(tripId, item.id) },
    ]);
  };

  if (!trip) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Card style={{ margin: spacing.lg, marginBottom: spacing.sm }}>
        <View style={styles.progressHeader}>
          <Text style={[typography.bodyBold, { color: colors.text }]}>
            Packed {checkedCount} of {items.length}
          </Text>
          <Text style={[typography.captionBold, { color: colors.primary }]}>
            {Math.round(progress * 100)}%
          </Text>
        </View>
        <ProgressBar progress={progress} style={{ marginTop: spacing.sm }} />

        <View style={[styles.actionRow, { marginTop: spacing.md, gap: spacing.sm }]}>
          <PrimaryButton
            title="Add Item"
            icon="add"
            onPress={openAddModal}
            style={{ flex: 1, minHeight: 44 }}
          />
          <SecondaryButton
            title="Regenerate"
            icon="sparkles-outline"
            onPress={handleRegenerate}
            style={{ flex: 1, minHeight: 44 }}
          />
        </View>

        {weatherNote ? (
          <Text style={[typography.caption, { color: colors.warning, marginTop: spacing.sm }]}>
            {weatherNote}
          </Text>
        ) : null}
      </Card>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 32 }}
        renderSectionHeader={({ section: { title } }) => (
          <Text
            style={[
              typography.captionBold,
              {
                color: colors.textSecondary,
                backgroundColor: colors.background,
                paddingVertical: spacing.sm,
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
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.checked }}
            style={[
              styles.itemRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                marginBottom: spacing.xs,
              },
            ]}
          >
            <Ionicons
              name={item.checked ? 'checkbox' : 'square-outline'}
              size={22}
              color={item.checked ? colors.success : colors.textMuted}
            />
            <Text
              style={[
                typography.body,
                {
                  flex: 1,
                  marginLeft: 12,
                  color: item.checked ? colors.textMuted : colors.text,
                  textDecorationLine: item.checked ? 'line-through' : 'none',
                },
              ]}
              numberOfLines={1}
            >
              {item.text}
            </Text>
            {item.source === 'auto' ? (
              <View
                style={[
                  styles.autoBadge,
                  { backgroundColor: colors.primaryLight, borderRadius: radius.sm },
                ]}
              >
                <Text style={[typography.small, { color: colors.primary }]}>Auto</Text>
              </View>
            ) : null}
            <Pressable
              onPress={() => confirmDelete(item)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${item.text}`}
              style={styles.deleteBtn}
            >
              <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
            </Pressable>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="briefcase-outline"
            title="Packing list is empty"
            subtitle="Add items manually or tap Regenerate to get smart suggestions."
          />
        }
      />

      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingItem ? 'Edit Item' : 'Add Packing Item'}
      >
        <Input
          label="Item Name *"
          placeholder="e.g., Sunglasses"
          value={itemText}
          onChangeText={(v) => {
            setItemText(v);
            if (error) setError('');
          }}
          error={error}
        />
        <Text style={[typography.captionBold, { color: colors.textSecondary, marginBottom: 8 }]}>
          Category
        </Text>
        <View style={[styles.chipsWrap, { marginBottom: spacing.lg }]}>
          {PACKING_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={itemCategory === cat}
              onPress={() => setItemCategory(cat)}
            />
          ))}
        </View>
        <PrimaryButton title={editingItem ? 'Save' : 'Add Item'} onPress={handleSaveItem} />
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionRow: { flexDirection: 'row' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  autoBadge: { paddingHorizontal: 6, paddingVertical: 2, marginRight: 6 },
  deleteBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
