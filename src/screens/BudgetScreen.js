import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useTrips } from '../context/TripsContext';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/ProgressBar';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { Chip } from '../components/Chip';
import { Input } from '../components/Input';
import { DateField } from '../components/DateField';
import { ModalSheet } from '../components/ModalSheet';
import { EmptyState } from '../components/EmptyState';
import { TripPicker } from '../components/TripPicker';
import { getExpenseCategoryIcon } from '../constants/categories';
import { computeBudgetSummary, filterAndSortExpenses } from '../utils/budget';
import { formatCurrency, formatDate } from '../utils/format';
import { validateExpenseForm } from '../utils/validation';

export function BudgetScreen({ tripId: propTripId }) {
  const isEmbedded = Boolean(propTripId);
  const { colors, typography, spacing, radius } = useTheme();
  const {
    trips,
    expenseCategories,
    selectedTripId,
    addExpense,
    updateExpense,
    deleteExpense,
  } = useTrips();

  const activeTripId = propTripId || selectedTripId;
  const trip = trips.find((t) => t.id === activeTripId);

  // Filter & sort states
  const [search, setSearch] = useState('');
  const [selectedCats, setSelectedCats] = useState([]);
  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [showFilters, setShowFilters] = useState(false);

  // Add/Edit Expense Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(expenseCategories[0] || 'Food');
  const [expenseDate, setExpenseDate] = useState(new Date());
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  const expenses = trip?.expenses || [];

  const summary = useMemo(
    () => computeBudgetSummary(expenses, trip?.budget),
    [expenses, trip?.budget]
  );

  const categoryTotals = useMemo(() => {
    const map = {};
    for (const cat of expenseCategories) map[cat] = 0;
    for (const exp of expenses) {
      const cat = exp.category || 'Other';
      map[cat] = (map[cat] || 0) + (Number(exp.amount) || 0);
    }
    return Object.entries(map)
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [expenses, expenseCategories]);

  const filteredExpenses = useMemo(
    () =>
      filterAndSortExpenses(expenses, {
        search,
        categories: selectedCats,
        dateFrom,
        dateTo,
        minAmount,
        maxAmount,
        sortBy,
      }),
    [expenses, search, selectedCats, dateFrom, dateTo, minAmount, maxAmount, sortBy]
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    selectedCats.length > 0 ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    Boolean(minAmount) ||
    Boolean(maxAmount);

  const clearFilters = () => {
    setSearch('');
    setSelectedCats([]);
    setDateFrom(null);
    setDateTo(null);
    setMinAmount('');
    setMaxAmount('');
  };

  const toggleFilterCategory = (cat) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const openAddModal = () => {
    setEditingExpense(null);
    setTitle('');
    setAmount('');
    setCategory(expenseCategories[0] || 'Food');
    setExpenseDate(new Date());
    setNote('');
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (exp) => {
    setEditingExpense(exp);
    setTitle(exp.title);
    setAmount(String(exp.amount));
    setCategory(exp.category || 'Other');
    setExpenseDate(exp.date ? new Date(exp.date) : new Date());
    setNote(exp.note || '');
    setErrors({});
    setModalVisible(true);
  };

  const handleSaveExpense = async () => {
    const validation = validateExpenseForm({ title, amount });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    if (editingExpense) {
      await updateExpense(trip.id, editingExpense.id, {
        title: title.trim(),
        amount: Number(amount),
        category,
        date: expenseDate.toISOString(),
        note: note.trim(),
      });
    } else {
      await addExpense(trip.id, {
        title,
        amount: Number(amount),
        category,
        date: expenseDate.toISOString(),
        note,
      });
    }
    setModalVisible(false);
  };

  const handleLongPress = (exp) => {
    Alert.alert(exp.title, 'Choose an action', [
      { text: 'Edit', onPress: () => openEditModal(exp) },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete Expense', `Delete "${exp.title}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => deleteExpense(trip.id, exp.id),
            },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (!trip) {
    return (
      <Screen safe={!isEmbedded}>
        <EmptyState
          icon="wallet-outline"
          title="No trip selected"
          subtitle="Create a trip first to track expenses and manage your budget."
        />
      </Screen>
    );
  }

  const budgetColor = summary.isOverBudget
    ? colors.danger
    : summary.isWarning
    ? colors.warning
    : colors.success;

  return (
    <Screen safe={!isEmbedded}>
      {!isEmbedded ? (
        <View style={{ paddingTop: spacing.md }}>
          <Text style={[typography.title, { color: colors.text, paddingHorizontal: spacing.lg, marginBottom: spacing.sm }]}>
            Budget
          </Text>
          <TripPicker />
        </View>
      ) : null}

      <FlatList
        data={filteredExpenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32, flexGrow: 1 }}
        ListHeaderComponent={
          <View>
            <Card style={{ marginBottom: spacing.md }}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>Total Spent</Text>
                  <Text style={[typography.title, { color: colors.text }]}>
                    {formatCurrency(summary.totalSpent)}
                  </Text>
                </View>
                {summary.budget !== null ? (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      Budget ({Math.round(summary.percentUsed)}%)
                    </Text>
                    <Text style={[typography.sectionHeader, { color: budgetColor }]}>
                      {formatCurrency(summary.budget)}
                    </Text>
                  </View>
                ) : null}
              </View>

              {summary.budget !== null ? (
                <>
                  <ProgressBar
                    progress={summary.percentUsed / 100}
                    color={budgetColor}
                    style={{ marginTop: spacing.md }}
                  />
                  <Text style={[typography.captionBold, { color: budgetColor, marginTop: spacing.xs }]}>
                    {summary.isOverBudget
                      ? `Over budget by ${formatCurrency(Math.abs(summary.remaining))}`
                      : `Remaining: ${formatCurrency(summary.remaining)}`}
                  </Text>
                </>
              ) : null}

              <PrimaryButton
                title="+ Add Expense"
                onPress={openAddModal}
                style={{ marginTop: spacing.md }}
              />
            </Card>

            {categoryTotals.length > 0 ? (
              <Card style={{ marginBottom: spacing.md }}>
                <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
                  By Category
                </Text>
                {categoryTotals.map(([cat, total]) => {
                  const ratio = summary.totalSpent > 0 ? total / summary.totalSpent : 0;
                  return (
                    <View key={cat} style={{ marginBottom: spacing.sm }}>
                      <View style={styles.rowBetween}>
                        <Text style={[typography.captionBold, { color: colors.text }]}>{cat}</Text>
                        <Text style={[typography.caption, { color: colors.textMuted }]}>
                          {formatCurrency(total)}
                        </Text>
                      </View>
                      <ProgressBar progress={ratio} color={colors.primary} height={6} style={{ marginTop: 4 }} />
                    </View>
                  );
                })}
              </Card>
            ) : null}

            <Input
              value={search}
              onChangeText={setSearch}
              placeholder="Search expenses by title..."
              containerStyle={{ marginBottom: spacing.sm }}
            />

            <View style={[styles.rowBetween, { marginBottom: spacing.sm }]}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['date', 'amount', 'category'].map((key) => (
                  <Chip
                    key={key}
                    label={key[0].toUpperCase() + key.slice(1)}
                    selected={sortBy === key}
                    onPress={() => setSortBy(key)}
                  />
                ))}
              </View>
              <Chip
                label={showFilters ? 'Hide Filters' : 'Filters'}
                icon="options-outline"
                selected={showFilters || hasActiveFilters}
                onPress={() => setShowFilters((p) => !p)}
              />
            </View>

            {showFilters ? (
              <Card alt style={{ marginBottom: spacing.md }}>
                <Text style={[typography.captionBold, { color: colors.textMuted, marginBottom: spacing.xs }]}>
                  Categories (multi-select)
                </Text>
                <View style={[styles.chipWrap, { marginBottom: spacing.md }]}>
                  {expenseCategories.map((cat) => (
                    <Chip
                      key={cat}
                      label={cat}
                      icon={getExpenseCategoryIcon(cat)}
                      selected={selectedCats.includes(cat)}
                      onPress={() => toggleFilterCategory(cat)}
                    />
                  ))}
                </View>

                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Input
                    label="Min Amount (INR)"
                    value={minAmount}
                    onChangeText={setMinAmount}
                    keyboardType="numeric"
                    placeholder="0"
                    containerStyle={{ flex: 1 }}
                  />
                  <Input
                    label="Max Amount (INR)"
                    value={maxAmount}
                    onChangeText={setMaxAmount}
                    keyboardType="numeric"
                    placeholder="50000"
                    containerStyle={{ flex: 1 }}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      title={dateFrom ? `From: ${formatDate(dateFrom)}` : 'From Date'}
                      onPress={() => setDateFrom(dateFrom ? null : new Date(Date.now() - 7 * 86400000).toISOString())}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      title={dateTo ? `To: ${formatDate(dateTo)}` : 'To Date'}
                      onPress={() => setDateTo(dateTo ? null : new Date().toISOString())}
                    />
                  </View>
                </View>
                {dateFrom ? (
                  <DateField label="From Date" value={new Date(dateFrom)} onChange={(d) => setDateFrom(d.toISOString())} style={{ marginTop: spacing.sm }} />
                ) : null}
                {dateTo ? (
                  <DateField label="To Date" value={new Date(dateTo)} onChange={(d) => setDateTo(d.toISOString())} />
                ) : null}

                {hasActiveFilters ? (
                  <SecondaryButton title="Clear filters" onPress={clearFilters} style={{ marginTop: spacing.sm }} />
                ) : null}
              </Card>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          expenses.length > 0 && hasActiveFilters ? (
            <EmptyState
              icon="search-outline"
              title="No expenses match these filters"
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          ) : (
            <EmptyState
              icon="receipt-outline"
              title="No expenses yet"
              subtitle="Tap + Add Expense to start tracking spending for this trip."
            />
          )
        }
        renderItem={({ item }) => {
          const iconName = getExpenseCategoryIcon(item.category);
          return (
            <Pressable
              onLongPress={() => handleLongPress(item)}
              style={({ pressed }) => [
                styles.expRow,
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
              {iconName ? (
                <View style={[styles.catIcon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.input }]}>
                  <Ionicons name={iconName} size={18} color={colors.primary} />
                </View>
              ) : null}
              <View style={{ flex: 1, marginLeft: iconName ? spacing.sm : 0 }}>
                <Text style={[typography.bodyBold, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                  {item.category} · {formatDate(item.date)}
                  {item.note ? ` · ${item.note}` : ''}
                </Text>
              </View>
              <Text style={[typography.bodyBold, { color: colors.text, marginLeft: spacing.sm }]}>
                {formatCurrency(item.amount)}
              </Text>
            </Pressable>
          );
        }}
      />

      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      >
        <Input
          label="Title"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            setErrors((p) => ({ ...p, title: undefined }));
          }}
          placeholder="e.g. Dinner"
          error={errors.title}
        />
        <Input
          label="Amount (INR)"
          value={amount}
          onChangeText={(t) => {
            setAmount(t);
            setErrors((p) => ({ ...p, amount: undefined }));
          }}
          placeholder="e.g. 650"
          keyboardType="numeric"
          error={errors.amount}
        />
        <Text style={[typography.captionBold, { color: colors.textMuted, marginBottom: spacing.xs }]}>
          Category
        </Text>
        <View style={[styles.chipWrap, { marginBottom: spacing.md }]}>
          {expenseCategories.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              icon={getExpenseCategoryIcon(cat)}
              selected={category === cat}
              onPress={() => setCategory(cat)}
            />
          ))}
        </View>
        <DateField label="Date" value={expenseDate} onChange={(d) => setExpenseDate(d)} />
        <Input label="Note (optional)" value={note} onChangeText={setNote} placeholder="Optional note" />
        <PrimaryButton title="Save Expense" onPress={handleSaveExpense} />
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  catIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
