import AsyncStorage from '@react-native-async-storage/async-storage';
import { generatePackingList, mergeRegeneratedItems } from '../services/packingGenerator';
import { aggregateDailyForecast } from '../services/weather';
import { validateBackupPayload } from '../services/backup';
import { migrateLegacyDataIfNeeded, SCHEMA_VERSION, STORAGE_KEYS } from '../services/storage';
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
  test('generates base, tripType, length, and weather items', () => {
    const { items, weatherAvailable } = generatePackingList({
      tripType: 'beach',
      days: 10,
      weather: {
        daily: [{ minTemp: 12, maxTemp: 33, rainProb: 60 }],
      },
    });

    expect(weatherAvailable).toBe(true);
    const texts = items.map((i) => i.text);
    expect(texts).toContain('Passport or ID');
    expect(texts).toContain('Swimwear');
    expect(texts).toContain('Laundry bag');
    expect(texts).toContain('Jacket or sweater');
    expect(texts).toContain('Umbrella or raincoat');
    expect(texts).toContain('Light cotton clothes');
  });

  test('mergeRegeneratedItems preserves manual items and checked state', () => {
    const existing = [
      { id: '1', text: 'Passport or ID', category: 'Documents', checked: true, source: 'auto' },
      { id: '2', text: 'Camera', category: 'Electronics', checked: true, source: 'manual' },
    ];
    const generated = [
      { id: '3', text: 'Passport or ID', category: 'Documents', checked: false, source: 'auto' },
      { id: '4', text: 'Toothbrush', category: 'Toiletries', checked: false, source: 'auto' },
    ];
    const merged = mergeRegeneratedItems(existing, generated);
    expect(merged).toHaveLength(3);
    expect(merged.find((i) => i.text === 'Passport or ID').checked).toBe(true);
    expect(merged.find((i) => i.text === 'Camera')).toBeDefined();
    expect(merged.find((i) => i.text === 'Toothbrush')).toBeDefined();
  });
});

describe('weather daily aggregation', () => {
  test('aggregates 3-hour entries into daily min/max/avg/rainProb', () => {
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
        pop: 0.5,
        weather: [{ main: 'Rain', description: 'light rain', icon: '10d' }],
      },
    ];
    const daily = aggregateDailyForecast(list);
    expect(daily).toHaveLength(1);
    expect(daily[0].minTemp).toBe(18);
    expect(daily[0].maxTemp).toBe(30);
    expect(daily[0].avgTemp).toBe(24);
    expect(daily[0].rainProb).toBe(50);
  });
});

describe('storage migration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('migrates legacy keys into My First Trip and removes old keys', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null); // schema version
    AsyncStorage.multiGet.mockResolvedValueOnce([
      ['packingList', JSON.stringify([{ text: 'Towel', checked: true }])],
      ['expenses', JSON.stringify([{ title: 'Taxi', amount: 500 }])],
      ['budget', JSON.stringify(10000)],
      ['total', null],
      ['destinations', JSON.stringify(['Goa'])],
    ]);
    AsyncStorage.getItem.mockResolvedValueOnce(null); // existing trips

    const res = await migrateLegacyDataIfNeeded();
    expect(res.migrated).toBe(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      STORAGE_KEYS.SCHEMA_VERSION,
      String(SCHEMA_VERSION)
    );
    expect(AsyncStorage.multiRemove).toHaveBeenCalled();
  });
});

describe('backup validation', () => {
  test('accepts valid v2 backup and rejects invalid payloads', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ app_schema_version: 99, trips: [] }).valid).toBe(false);
    expect(
      validateBackupPayload({
        app_schema_version: 2,
        trips: [{ id: 't1', name: 'Goa' }],
      }).valid
    ).toBe(true);
  });
});

describe('budget & validation', () => {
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
