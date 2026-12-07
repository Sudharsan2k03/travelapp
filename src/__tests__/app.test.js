import AsyncStorage from '@react-native-async-storage/async-storage';
import { generatePackingList, mergeRegeneratedItems } from '../services/packingGenerator';
import { aggregateDailyForecast } from '../services/weather';
import {
  loadAppState,
  migrateToV3IfNeeded,
  SCHEMA_VERSION,
  STORAGE_KEYS,
} from '../services/storage';
import { computeBudgetSummary, filterAndSortExpenses } from '../utils/budget';
import { formatCurrency } from '../utils/format';
import { validateExpenseForm, validateTripForm } from '../utils/validation';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  multiGet: jest.fn(),
  multiRemove: jest.fn(),
  getAllKeys: jest.fn(),
}));

describe('packingGenerator', () => {
  test('generates base items and length rules', () => {
    const items = generatePackingList({ tripType: 'other', days: 15 });
    const texts = items.map((i) => i.text);

    expect(texts).toContain('Passport or ID');
    expect(texts).toContain('Phone charger');
    expect(texts).toContain('Toothbrush');
    expect(texts).toContain('Toothpaste');
    expect(texts).toContain('Medicines');
    expect(texts).toContain('Underwear (16)');
    expect(texts).toContain('Socks (16)');
    expect(texts).toContain('Change of clothes (8)');
    expect(texts).toContain('Sleepwear');
    expect(texts).toContain('Laundry bag');
    expect(texts).toContain('Detergent');
    expect(texts).toContain('Second pair of shoes');
  });

  test.each([
    ['beach', ['Swimwear', 'Sunscreen', 'Sunglasses', 'Flip-flops']],
    ['hiking', ['Walking shoes', 'Rain jacket', 'Water bottle', 'First aid kit']],
    ['business', ['Formal shirts', 'Laptop', 'Laptop charger', 'ID card']],
    ['winter', ['Thermal wear', 'Gloves', 'Woolen cap', 'Moisturizer']],
    ['city', ['Comfortable shoes', 'Power bank', 'Offline map note']],
    ['family', ["Kids' medicine", 'Snacks', 'Extra bag']],
  ])('applies built-in trip type rules for %s', (type, expected) => {
    const items = generatePackingList({ tripType: type, days: 3 });
    const texts = items.map((i) => i.text);
    for (const item of expected) {
      expect(texts).toContain(item);
    }
  });

  test('applies custom trip type packingTemplate only', () => {
    const items = generatePackingList({
      tripType: { name: 'Photography', packingTemplate: ['DSLR Camera', 'Tripod'] },
      days: 2,
    });
    const texts = items.map((i) => i.text);
    expect(texts).toContain('DSLR Camera');
    expect(texts).toContain('Tripod');
    expect(texts).not.toContain('Swimwear');
  });

  test('applies weather rules strictly above/below thresholds', () => {
    // At exact boundary: 30, 15, 40 -> should NOT trigger weather extras
    const boundary = generatePackingList({
      tripType: 'other',
      days: 2,
      destinations: [{ id: 'd1', name: 'Pune', country: 'IN' }],
      forecasts: { d1: { daily: [{ maxTemp: 30, minTemp: 15, rainProb: 40 }] } },
    }).map((i) => i.text);
    expect(boundary).not.toContain('Sunscreen');
    expect(boundary).not.toContain('Jacket');
    expect(boundary).not.toContain('Umbrella or raincoat');

    // Past thresholds: 31, 14, 41 -> triggers all weather rules
    const triggered = generatePackingList({
      tripType: 'other',
      days: 2,
      destinations: [{ id: 'd1', name: 'Pune', country: 'IN' }],
      forecasts: { d1: { daily: [{ maxTemp: 31, minTemp: 14, rainProb: 41 }] } },
    });
    const texts = triggered.map((i) => i.text);
    expect(texts).toContain('Sunscreen');
    expect(texts).toContain('Cap');
    expect(texts).toContain('Light cotton clothes');
    expect(texts).toContain('Jacket');
    expect(texts).toContain('Sweater');
    expect(texts).toContain('Woolen cap');
    expect(texts).toContain('Umbrella or raincoat');
    expect(triggered.find((i) => i.text === 'Jacket').sourceLabel).toBe('Auto · Pune');
  });

  test('applies hill station rule only when country is IN', () => {
    const ootyIN = generatePackingList({
      tripType: 'other',
      days: 2,
      destinations: [{ id: 'd1', name: 'Ooty', country: 'IN' }],
    }).map((i) => i.text);
    expect(ootyIN).toContain('Warm layers');
    expect(ootyIN).toContain('Closed shoes note');

    const ootyForeign = generatePackingList({
      tripType: 'other',
      days: 2,
      destinations: [{ id: 'd2', name: 'Ooty', country: 'US' }],
    }).map((i) => i.text);
    expect(ootyForeign).not.toContain('Warm layers');
    expect(ootyForeign).toContain('Visa or eVisa check');
  });

  test('applies foreign destination rule when country is not IN', () => {
    const items = generatePackingList({
      tripType: 'other',
      days: 3,
      destinations: [{ id: 'd1', name: 'Tokyo', country: 'JP' }],
    }).map((i) => i.text);

    expect(items).toContain('Passport validity check');
    expect(items).toContain('Visa or eVisa check');
    expect(items).toContain('Travel insurance');
    expect(items).toContain('Power adapter');
  });

  test('merges multi-destination rules without duplicates and handles weather-pending', () => {
    // Weather pending initially
    const initial = generatePackingList({
      tripType: 'other',
      days: 3,
      destinations: [
        { id: 'd1', name: 'Ooty', country: 'IN' },
        { id: 'd2', name: 'Bangkok', country: 'TH' },
      ],
      forecasts: {},
    });
    expect(initial.map((i) => i.text)).toContain('Warm layers');
    expect(initial.map((i) => i.text)).toContain('Power adapter');

    // Simulate user checking an item and adding a manual item
    const userList = [
      { ...initial[0], checked: true },
      ...initial.slice(1),
      { id: 'm1', text: 'Camera', category: 'Electronics', checked: true, source: 'manual' },
    ];

    // Weather arrives later
    const withWeather = generatePackingList({
      tripType: 'other',
      days: 3,
      destinations: [
        { id: 'd1', name: 'Ooty', country: 'IN' },
        { id: 'd2', name: 'Bangkok', country: 'TH' },
      ],
      forecasts: {
        d2: { daily: [{ minTemp: 25, maxTemp: 34, rainProb: 60 }] },
      },
    });

    const merged = mergeRegeneratedItems(userList, withWeather);
    expect(merged.find((i) => i.text === initial[0].text).checked).toBe(true);
    expect(merged.find((i) => i.text === 'Camera')).toBeDefined();
    expect(merged.map((i) => i.text)).toContain('Umbrella or raincoat');
    // No duplicate texts
    const lowerTexts = merged.map((i) => i.text.toLowerCase());
    expect(new Set(lowerTexts).size).toBe(lowerTexts.length);
  });
});

describe('budget calculations and filters', () => {
  const sampleExpenses = [
    { id: 'e1', title: 'Train Ticket', amount: 1200, category: 'Transport', date: '2026-12-01T10:00:00.000Z', note: '' },
    { id: 'e2', title: 'Hotel Stay', amount: 6800, category: 'Stay', date: '2026-12-02T12:00:00.000Z', note: '' },
    { id: 'e3', title: 'Lunch', amount: 500, category: 'Food', date: '2026-12-03T13:00:00.000Z', note: 'Cafe' },
    { id: 'e4', title: 'Souvenirs', amount: 2000, category: 'Shopping', date: '2026-12-04T18:00:00.000Z', note: '' },
  ];

  test('computes totals, percent, warning at 80%, and over-budget at 100%', () => {
    const warn = computeBudgetSummary([{ amount: 8000 }], 10000);
    expect(warn.totalSpent).toBe(8000);
    expect(warn.percentUsed).toBe(80);
    expect(warn.isWarning).toBe(true);
    expect(warn.isOverBudget).toBe(false);

    const over = computeBudgetSummary(sampleExpenses, 10000);
    expect(over.totalSpent).toBe(10500);
    expect(over.remaining).toBe(-500);
    expect(over.percentUsed).toBe(105);
    expect(over.isOverBudget).toBe(true);
  });

  test('filters by search, category, date range, amount range, and sorts', () => {
    expect(filterAndSortExpenses(sampleExpenses, { search: 'cafe' })).toHaveLength(1);
    expect(filterAndSortExpenses(sampleExpenses, { categories: ['Food', 'Stay'] })).toHaveLength(2);
    expect(
      filterAndSortExpenses(sampleExpenses, {
        minAmount: 1000,
        maxAmount: 3000,
        sortBy: 'amount',
      }).map((e) => e.id)
    ).toEqual(['e4', 'e1']);

    expect(
      filterAndSortExpenses(sampleExpenses, {
        dateFrom: '2026-12-02T00:00:00.000Z',
        dateTo: '2026-12-03T00:00:00.000Z',
      }).map((e) => e.id)
    ).toEqual(['e3', 'e2']);

    expect(
      filterAndSortExpenses(sampleExpenses, { sortBy: 'category' }).map((e) => e.category)
    ).toEqual(['Food', 'Shopping', 'Stay', 'Transport']);
  });

  test('formats INR and validates forms', () => {
    expect(formatCurrency(1500)).toContain('1,500');
    expect(validateExpenseForm({ title: '', amount: 0 }).valid).toBe(false);
    expect(validateExpenseForm({ title: 'Lunch', amount: 250 }).valid).toBe(true);
    expect(
      validateTripForm({
        name: 'Trip',
        startDate: '2026-12-10T00:00:00.000Z',
        endDate: '2026-12-05T00:00:00.000Z',
      }).valid
    ).toBe(false);
  });
});

describe('weather daily aggregation', () => {
  test('aggregates 3-hour entries into daily min, max, avg, and rainProb', () => {
    const list = [
      {
        dt: 1700000000,
        dt_txt: '2026-12-02 09:00:00',
        main: { temp: 20, temp_min: 18, temp_max: 22 },
        pop: 0.2,
        weather: [{ main: 'Clouds', description: 'scattered clouds', icon: '03d' }],
      },
      {
        dt: 1700010800,
        dt_txt: '2026-12-02 15:00:00',
        main: { temp: 28, temp_min: 26, temp_max: 30 },
        pop: 0.55,
        weather: [{ main: 'Rain', description: 'light rain', icon: '10d' }],
      },
    ];
    const daily = aggregateDailyForecast(list);
    expect(daily).toHaveLength(1);
    expect(daily[0].minTemp).toBe(18);
    expect(daily[0].maxTemp).toBe(30);
    expect(daily[0].avgTemp).toBe(24);
    expect(daily[0].rainProb).toBe(55);
  });
});

describe('storage migration v2 to v3 and corruption safety', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('migrates v2 data to v3 without loss and is idempotent', async () => {
    const v2Trips = [
      {
        id: 't1',
        name: 'Goa Trip',
        tripType: 'beach',
        startDate: '2026-12-10T00:00:00.000Z',
        endDate: '2026-12-12T00:00:00.000Z',
        budget: 15000,
        destinations: [{ id: 'd1', name: 'Goa', country: 'IN', lat: 15.3, lon: 74.1, order: 0 }],
        packingItems: [{ id: 'p1', text: 'Towel', category: 'Misc', checked: true, source: 'manual' }],
        expenses: [{ id: 'e1', title: 'Dinner', amount: 800, category: 'Food', date: '2026-12-10T00:00:00.000Z' }],
      },
    ];

    AsyncStorage.getItem
      .mockResolvedValueOnce('2') // schema version
      .mockResolvedValueOnce(JSON.stringify(v2Trips)) // trips
      .mockResolvedValueOnce(JSON.stringify({ defaultTripType: 'beach', weatherUnits: 'imperial' })) // settings
      .mockResolvedValueOnce(null) // tripTypes
      .mockResolvedValueOnce(null); // expenseCategories

    const first = await migrateToV3IfNeeded();
    expect(first.migrated).toBe(true);
    expect(first.corrupted).toBe(false);

    const savedTripsCall = AsyncStorage.setItem.mock.calls.find(
      ([k]) => k === STORAGE_KEYS.TRIPS
    );
    const savedTrips = JSON.parse(savedTripsCall[1]);
    expect(savedTrips[0].tripTypeName).toBe('Beach');
    expect(savedTrips[0].expenses[0].title).toBe('Dinner');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      STORAGE_KEYS.SCHEMA_VERSION,
      String(SCHEMA_VERSION)
    );

    // Second run: already at v3, does nothing
    jest.clearAllMocks();
    AsyncStorage.getItem.mockResolvedValueOnce('3');
    const second = await migrateToV3IfNeeded();
    expect(second.migrated).toBe(false);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  test('falls back safely when stored JSON is corrupted', async () => {
    AsyncStorage.getItem
      .mockResolvedValueOnce('2') // schema version
      .mockResolvedValueOnce('{bad-json') // corrupted trips
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);

    const state = await loadAppState();
    expect(state.corrupted).toBe(true);
    expect(state.trips).toEqual([]);
    expect(state.expenseCategories).toContain('Other');
  });
});
