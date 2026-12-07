import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTrips } from '../context/TripsContext';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/ProgressBar';
import { PrimaryButton } from '../components/Button';
import { Chip } from '../components/Chip';
import { Input } from '../components/Input';
import { ModalSheet } from '../components/ModalSheet';
import { EmptyState } from '../components/EmptyState';
import { TripPicker } from '../components/TripPicker';
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_ICONS } from '../constants/categories';
import { formatCurrency, formatDate } from '../utils/format';
import { validateExpenseForm } from '../utils/validation';

export function BudgetScreen({ tripId: propTripId }) {
  const isEmbedded = Boolean(propTripId);
  const { colors, typography, spacing, radius } = useTheme();
  const { trips, selectedTripId, addExpense, updateExpense, deleteExpense } = useTrips();

  const activeTripId = propTripId || selectedTripId;
  const trip = trips.find((t) => t.id === activeTripId);

  const [sortBy, setSortBy] = useState('date'); // 'date' | 'amount' | 'category'
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  const expenses = trip?.expenses || [];
  const budget = Number(trip?.budget) || 0;

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  );

  const remaining = budget - totalSpent;
  const pct = budget > 0 ? totalSpent / budget : 0;

  const categoryTotals = useMemo(() => {
    const map = {};
    for (const cat of EXPENSE_CATEGORIES) map[cat] = 0;
    for (const exp of expenses) {
      const cat = EXPENSE_CATEGORIES.includes(exp.category) ? exp.category : 'Other';
      map[cat] += Number(exp.amount) || 0;
    }
    return Object.entries(map)
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const sortedExpenses = useMemo(() => {
    const list = [...expenses];
    if (sortBy === 'amount') {
      return list.sort((a, b) => Number(b.amount) - Number(a.amount));
    }
    if (sortBy === 'category') {
      return list.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
    }
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, sortBy]);

  const openAddModal = () => {
    setEditingExpense(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
    setNote('');
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (exp) => {
    setEditingExpense(exp);
    setTitle(exp.title);
    setAmount(String(exp.amount));
    setCategory(exp.category || 'Other');
    setNote(exp.note || '');
    setErrors({});
    setModalVisible(true);
  };

  const handleSave = async () => {
    const validation = validateExpenseForm({ title, amount });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    if (editingExpense) {
      await updateExpense(activeTripId, editingExpense.id, {
        title: title.trim(),
        amount: Number(amount),
        category,
        note: note.trim(),
      });
    } else {
      await addExpense(activeTripId, {
        title,
        amount: Number(amount),
        category,
        date: new Date().toISOString(),
        note,
      });
    }
    setModalVisible(false);
  };

  const confirmDelete = (exp) => {
    Alert.alert('Delete Expense', `Remove "${exp.title}" (${formatCurrency(exp.amount)})?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteExpense(activeTripId, exp.id) },
    ]);
  };

  const Container = isEmbedded ? View : SafeAreaView;
  const containerProps = isEmbedded ? {} : { edges: ['top'] };

  if (!trip) {
    return (
      <Container style={[styles.container, { backgroundColor: colors.background }]} {...containerProps}>
        <EmptyState
          icon="wallet-outline"
          title="No trip selected"
          subtitle="Create a trip first to track your budget and expenses."
        />
      </Container>
    );
  }

  const barColor =
    pct >= 1 ? colors.danger : pct >= 0.8 ? colors.warning : colors.success;

  return (
    <Container style={[styles.container, { backgroundColor: colors.background }]} {...containerProps}>
      {!isEmbedded ? (
        <View style={{ paddingTop: spacing.md }}>
          <TripPicker />
        </View>
      ) : null}

      <FlatList
        data={sortedExpenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32 }}
        ListHeaderComponent={
          <>
            <Card style={{ marginBottom: spacing.md }}>
              <View style={styles.summaryRow}>
                <View>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>Total Spent</Text>
                  <Text style={[typography.h2, { color: pct >= 1 ? colors.danger : colors.text }]}>
                    {formatCurrency(totalSpent)}
                  </Text>
                </View>
                {budget > 0 ? (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      {remaining >= 0 ? 'Remaining' : 'Over Budget'}
                    </Text>
                    <Text
                      style={[
                        typography.h3,
                        { color: remaining >= 0 ? colors.success : colors.danger },
                      ]}
                    >
                      {formatCurrency(Math.abs(remaining))}
                    </Text>
                  </View>
                ) : null}
              </View>

              {budget > 0 ? (
                <View style={{ marginTop: spacing.md }}>
                  <View style={styles.summaryRow}>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Budget: {formatCurrency(budget)}
                    </Text>
                    <Text style={[typography.captionBold, { color: barColor }]}>
                      {Math.round(pct * 100)}%
                    </Text>
                  </View>
                  <ProgressBar progress={pct} color={barColor} style={{ marginTop: 6 }} />
                  {pct >= 0.8 && pct < 1 ? (
                    <Text style={[typography.caption, { color: colors.warning, marginTop: 6 }]}>
                      Warning: You have used over 80% of your budget.
                    </Text>
                  ) : null}
                  {pct >= 1 ? (
                    <Text style={[typography.captionBold, { color: colors.danger, marginTop: 6 }]}>
                      Over budget!
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <PrimaryButton
                title="Add Expense"
                icon="add"
                onPress={openAddModal}
                style={{ marginTop: spacing.md }}
              />
            </Card>

            {categoryTotals.length > 0 ? (
              <Card style={{ marginBottom: spacing.md }}>
                <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
                  By Category
                </Text>
                {categoryTotals.map(([cat, val]) => {
                  const ratio = totalSpent > 0 ? val / totalSpent : 0;
                  return (
                    <View key={cat} style={{ marginBottom: spacing.sm }}>
                      <View style={styles.summaryRow}>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>{cat}</Text>
                        <Text style={[typography.captionBold, { color: colors.text }]}>
                          {formatCurrency(val)}
                        </Text>
                      </View>
                      <ProgressBar progress={ratio} color={colors.primary} height={6} style={{ marginTop: 4 }} />
                    </View>
                  );
                })}
              </Card>
            ) : null}

            <View style={[styles.sortRow, { marginBottom: spacing.sm }]}>
              <Text style={[typography.h3, { color: colors.text }]}>Expenses</Text>
              <View style={styles.sortChips}>
                {['date', 'amount', 'category'].map((key) => (
                  <Chip
                    key={key}
                    label={key.charAt(0).toUpperCase() + key.slice(1)}
                    selected={sortBy === key}
                    onPress={() => setSortBy(key)}
                    style={{ minHeight: 32, paddingHorizontal: 10 }}
                  />
                ))}
              </View>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <Pressable
            onLongPress={() => openEditModal(item)}
            style={[
              styles.expRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                marginBottom: spacing.xs,
              },
            ]}
          >
            <View
              style={[
                styles.catIcon,
                { backgroundColor: colors.primaryLight, borderRadius: radius.sm },
              ]}
            >
              <Ionicons
                name={EXPENSE_CATEGORY_ICONS[item.category] || 'ellipsis-horizontal-circle-outline'}
                size={18}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[typography.bodyBold, { color: colors.text }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.category} • {formatDate(item.date)}
              </Text>
            </View>
            <Text style={[typography.bodyBold, { color: colors.text, marginRight: 8 }]}>
              {formatCurrency(item.amount)}
            </Text>
            <Pressable
              onPress={() => confirmDelete(item)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${item.title}`}
              style={styles.deleteBtn}
            >
              <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
            </Pressable>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="No expenses yet"
            subtitle="Tap Add Expense to start tracking your trip spending."
          />
        }
      />

      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      >
        <Input
          label="Title *"
          placeholder="e.g., Airport Taxi"
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            if (errors.title) setErrors((e) => ({ ...e, title: undefined }));
          }}
          error={errors.title}
        />
        <Input
          label="Amount (INR) *"
          placeholder="e.g., 850"
          keyboardType="numeric"
          value={amount}
          onChangeText={(v) => {
            setAmount(v);
            if (errors.amount) setErrors((e) => ({ ...e, amount: undefined }));
          }}
          error={errors.amount}
        />
        <Text style={[typography.captionBold, { color: colors.textSecondary, marginBottom: 8 }]}>
          Category
        </Text>
        <View style={[styles.chipsWrap, { marginBottom: spacing.md }]}>
          {EXPENSE_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={category === cat}
              onPress={() => setCategory(cat)}
            />
          ))}
        </View>
        <Input
          label="Note (Optional)"
          placeholder="Any details..."
          value={note}
          onChangeText={setNote}
        />
        <PrimaryButton title={editingExpense ? 'Save' : 'Add Expense'} onPress={handleSave} />
      </ModalSheet>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sortChips: { flexDirection: 'row', gap: 6 },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
  },
  catIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  deleteBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
