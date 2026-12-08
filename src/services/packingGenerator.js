import { BUILTIN_TRIP_TYPES } from '../constants/tripTypes';
import { isIndianHillStation } from '../constants/hillStations';
import { generateId } from '../utils/ids';

const ITEM_CATEGORY_MAP = {
  'passport or id': 'Documents',
  'id card': 'Documents',
  'offline map note': 'Documents',
  'passport validity check': 'Documents',
  'visa or evisa check': 'Documents',
  'travel insurance': 'Documents',
  'phone charger': 'Electronics',
  'laptop': 'Electronics',
  'laptop charger': 'Electronics',
  'power bank': 'Electronics',
  'power adapter': 'Electronics',
  'toothbrush': 'Toiletries',
  'toothpaste': 'Toiletries',
  'sunscreen': 'Toiletries',
  'moisturizer': 'Toiletries',
  'detergent': 'Toiletries',
  'medicines': 'Medicine',
  'first aid kit': 'Medicine',
  "kids' medicine": 'Medicine',
  'sleepwear': 'Clothing',
  'swimwear': 'Clothing',
  'flip-flops': 'Clothing',
  'walking shoes': 'Clothing',
  'rain jacket': 'Clothing',
  'formal shirts': 'Clothing',
  'thermal wear': 'Clothing',
  'gloves': 'Clothing',
  'woolen cap': 'Clothing',
  'comfortable shoes': 'Clothing',
  'cap': 'Clothing',
  'light cotton clothes': 'Clothing',
  'jacket': 'Clothing',
  'sweater': 'Clothing',
  'warm layers': 'Clothing',
  'closed shoes': 'Clothing',
  'second pair of shoes': 'Clothing',
  'sunglasses': 'Misc',
  'water bottle': 'Misc',
  'snacks': 'Misc',
  'extra bag': 'Misc',
  'umbrella or raincoat': 'Misc',
  'laundry bag': 'Misc',
};

function inferCategory(text) {
  const key = (text || '').trim().toLowerCase();
  if (ITEM_CATEGORY_MAP[key]) return ITEM_CATEGORY_MAP[key];
  if (key.startsWith('underwear') || key.startsWith('socks') || key.startsWith('change of clothes')) {
    return 'Clothing';
  }
  return 'Misc';
}

function resolveTripTypeTemplate(tripType) {
  if (!tripType) return [];
  if (typeof tripType === 'string') {
    const found = BUILTIN_TRIP_TYPES.find(
      (t) =>
        t.builtinKey === tripType.toLowerCase() ||
        t.name.toLowerCase() === tripType.toLowerCase() ||
        t.id === tripType
    );
    return found ? found.packingTemplate : [];
  }
  if (Array.isArray(tripType.packingTemplate)) {
    return tripType.packingTemplate;
  }
  if (tripType.builtinKey) {
    const found = BUILTIN_TRIP_TYPES.find((t) => t.builtinKey === tripType.builtinKey);
    return found ? found.packingTemplate : [];
  }
  return [];
}

/**
 * Pure rule-based smart packing list generator.
 * Always evaluates weather thresholds in Celsius internally.
 *
 * @param {{
 *   tripType?: string | { name?: string, builtinKey?: string, packingTemplate?: string[] },
 *   days?: number,
 *   destinations?: Array<{ id?: string, name: string, country?: string }>,
 *   forecasts?: Record<string, { daily?: Array<{ minTemp?: number, maxTemp?: number, rainProb?: number }> }>
 * }} params
 * @returns {Array<{
 *   id: string,
 *   text: string,
 *   category: string,
 *   checked: boolean,
 *   source: 'auto',
 *   sourceLabel?: string
 * }>}
 */
export function generatePackingList({
  tripType = 'other',
  days = 1,
  destinations = [],
  forecasts = {},
} = {}) {
  const safeDays = Math.max(1, Number(days) || 1);
  const clothesSets = Math.max(1, Math.ceil(safeDays / 2));

  const rawItems = [
    { text: 'Passport or ID', category: 'Documents' },
    { text: 'Phone charger', category: 'Electronics' },
    { text: 'Toothbrush', category: 'Toiletries' },
    { text: 'Toothpaste', category: 'Toiletries' },
    { text: 'Medicines', category: 'Medicine' },
    { text: `Underwear (${safeDays + 1})`, category: 'Clothing' },
    { text: `Socks (${safeDays + 1})`, category: 'Clothing' },
    { text: `Change of clothes (${clothesSets})`, category: 'Clothing' },
    { text: 'Sleepwear', category: 'Clothing' },
  ];

  const templateItems = resolveTripTypeTemplate(tripType);
  for (const itemText of templateItems) {
    const trimmed = (itemText || '').trim();
    if (trimmed) {
      rawItems.push({ text: trimmed, category: inferCategory(trimmed) });
    }
  }

  if (safeDays > 7) {
    rawItems.push({ text: 'Laundry bag', category: 'Misc' });
    rawItems.push({ text: 'Detergent', category: 'Toiletries' });
  }
  if (safeDays > 14) {
    rawItems.push({ text: 'Second pair of shoes', category: 'Clothing' });
  }

  const destList = Array.isArray(destinations) ? destinations : [];
  for (const dest of destList) {
    const destName = (dest?.name || '').trim();
    const country = (dest?.country || '').trim().toUpperCase();
    const label = destName ? `Auto · ${destName}` : 'Auto';

    if (isIndianHillStation(destName, country)) {
      rawItems.push({ text: 'Jacket', category: 'Clothing', sourceLabel: label });
      rawItems.push({ text: 'Warm layers', category: 'Clothing', sourceLabel: label });
      rawItems.push({ text: 'Closed shoes', category: 'Clothing', sourceLabel: label });
    }

    if (country && country !== 'IN') {
      rawItems.push({ text: 'Passport validity check', category: 'Documents', sourceLabel: label });
      rawItems.push({ text: 'Visa or eVisa check', category: 'Documents', sourceLabel: label });
      rawItems.push({ text: 'Travel insurance', category: 'Documents', sourceLabel: label });
      rawItems.push({ text: 'Power adapter', category: 'Electronics', sourceLabel: label });
    }

    const forecast =
      (dest?.id && forecasts?.[dest.id]) ||
      (destName && forecasts?.[destName]) ||
      null;
    const daily = forecast?.daily;

    if (Array.isArray(daily) && daily.length > 0) {
      const maxTemp = Math.max(...daily.map((d) => d.maxTemp ?? -Infinity));
      const minTemp = Math.min(...daily.map((d) => d.minTemp ?? Infinity));
      const hasRain = daily.some((d) => (d.rainProb ?? 0) > 40);

      if (maxTemp > 30) {
        rawItems.push({ text: 'Sunscreen', category: 'Toiletries', sourceLabel: label });
        rawItems.push({ text: 'Cap', category: 'Clothing', sourceLabel: label });
        rawItems.push({ text: 'Sunglasses', category: 'Misc', sourceLabel: label });
        rawItems.push({ text: 'Light cotton clothes', category: 'Clothing', sourceLabel: label });
        rawItems.push({ text: 'Water bottle', category: 'Misc', sourceLabel: label });
      }
      if (minTemp < 15) {
        rawItems.push({ text: 'Jacket', category: 'Clothing', sourceLabel: label });
        rawItems.push({ text: 'Sweater', category: 'Clothing', sourceLabel: label });
        rawItems.push({ text: 'Woolen cap', category: 'Clothing', sourceLabel: label });
      }
      if (hasRain) {
        rawItems.push({ text: 'Umbrella or raincoat', category: 'Misc', sourceLabel: label });
      }
    }
  }

  const seen = new Set();
  const items = [];
  for (const item of rawItems) {
    const key = item.text.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      items.push({
        id: generateId('pack'),
        text: item.text,
        category: item.category || inferCategory(item.text),
        checked: false,
        source: 'auto',
        ...(item.sourceLabel ? { sourceLabel: item.sourceLabel } : {}),
      });
    }
  }

  return items;
}

/**
 * Reconciles existing packing items with newly generated auto items:
 * - Never deletes manual items.
 * - Never deletes auto items the user checked.
 * - Removes unchecked auto items that are no longer needed.
 * - Adds missing auto items without changing checked state of existing items.
 *
 * @param {Array} existingItems
 * @param {Array} generatedItems
 * @returns {Array}
 */
export function reconcilePackingItems(existingItems = [], generatedItems = []) {
  const generatedByKey = new Map();
  for (const item of generatedItems) {
    generatedByKey.set(item.text.trim().toLowerCase(), item);
  }

  const kept = [];
  const keptKeys = new Set();

  for (const existing of existingItems) {
    const key = (existing.text || '').trim().toLowerCase();
    if (existing.source === 'manual' || existing.checked) {
      kept.push(existing);
      keptKeys.add(key);
      continue;
    }

    // Unchecked auto item: keep only if still in generatedItems
    if (generatedByKey.has(key)) {
      const fresh = generatedByKey.get(key);
      kept.push({
        ...existing,
        ...(fresh.sourceLabel ? { sourceLabel: fresh.sourceLabel } : {}),
      });
      keptKeys.add(key);
    }
  }

  const missingAuto = generatedItems.filter(
    (item) => !keptKeys.has(item.text.trim().toLowerCase())
  );

  return [...kept, ...missingAuto];
}
