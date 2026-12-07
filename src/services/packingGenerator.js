import { generateId } from '../utils/ids';

const TRIP_TYPE_ITEMS = {
  beach: [
    { text: 'Swimwear', category: 'Clothing' },
    { text: 'Sunscreen', category: 'Toiletries' },
    { text: 'Sunglasses', category: 'Misc' },
    { text: 'Flip-flops', category: 'Clothing' },
  ],
  hiking: [
    { text: 'Walking shoes', category: 'Clothing' },
    { text: 'Rain jacket', category: 'Clothing' },
    { text: 'Water bottle', category: 'Misc' },
    { text: 'First aid kit', category: 'Medicine' },
  ],
  business: [
    { text: 'Formal shirts', category: 'Clothing' },
    { text: 'Laptop', category: 'Electronics' },
    { text: 'Laptop charger', category: 'Electronics' },
    { text: 'ID card', category: 'Documents' },
  ],
  winter: [
    { text: 'Thermal wear', category: 'Clothing' },
    { text: 'Gloves', category: 'Clothing' },
    { text: 'Woolen cap', category: 'Clothing' },
    { text: 'Moisturizer', category: 'Toiletries' },
  ],
  city: [
    { text: 'Comfortable shoes', category: 'Clothing' },
    { text: 'Power bank', category: 'Electronics' },
    { text: 'Map or offline maps note', category: 'Documents' },
  ],
  family: [
    { text: "Kids' medicine", category: 'Medicine' },
    { text: 'Snacks', category: 'Misc' },
    { text: 'Extra bag', category: 'Misc' },
  ],
  other: [],
};

/**
 * Generates an automatic packing list based on trip type, duration, and weather forecast.
 * @param {{
 *   tripType?: string,
 *   days?: number,
 *   weather?: { daily?: Array<{ minTemp: number, maxTemp: number, rainProb: number }> } | null,
 *   destinations?: Array
 * }} params
 * @returns {{ items: Array<{ id: string, text: string, category: string, checked: boolean, source: 'auto' }>, weatherAvailable: boolean }}
 */
export function generatePackingList({ tripType = 'other', days = 1, weather = null } = {}) {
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
    { text: `Change of clothes (${clothesSets} sets)`, category: 'Clothing' },
    { text: 'Sleepwear', category: 'Clothing' },
  ];

  // Trip type rules
  const typeExtras = TRIP_TYPE_ITEMS[tripType] || [];
  rawItems.push(...typeExtras);

  // Length rules
  if (safeDays > 7) {
    rawItems.push({ text: 'Laundry bag', category: 'Misc' });
    rawItems.push({ text: 'Extra detergent note', category: 'Toiletries' });
  }
  if (safeDays > 14) {
    rawItems.push({ text: 'Second pair of shoes', category: 'Clothing' });
  }

  // Weather rules
  let weatherAvailable = false;
  const daily = weather?.daily;
  if (Array.isArray(daily) && daily.length > 0) {
    weatherAvailable = true;
    const maxTemp = Math.max(...daily.map((d) => d.maxTemp ?? -Infinity));
    const minTemp = Math.min(...daily.map((d) => d.minTemp ?? Infinity));
    const hasRain = daily.some((d) => (d.rainProb ?? 0) > 40);

    if (maxTemp > 30) {
      rawItems.push({ text: 'Sunscreen', category: 'Toiletries' });
      rawItems.push({ text: 'Cap', category: 'Clothing' });
      rawItems.push({ text: 'Light cotton clothes', category: 'Clothing' });
    }
    if (minTemp < 15) {
      rawItems.push({ text: 'Jacket or sweater', category: 'Clothing' });
    }
    if (hasRain) {
      rawItems.push({ text: 'Umbrella or raincoat', category: 'Misc' });
    }
  }

  // Deduplicate by lowercase text
  const seen = new Set();
  const items = [];
  for (const item of rawItems) {
    const key = item.text.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      items.push({
        id: generateId('pack'),
        text: item.text,
        category: item.category,
        checked: false,
        source: 'auto',
      });
    }
  }

  return { items, weatherAvailable };
}

/**
 * Merges newly generated auto items into an existing packing list without
 * removing manual items or resetting checked state.
 * @param {Array} existingItems
 * @param {Array} generatedItems
 * @returns {Array}
 */
export function mergeRegeneratedItems(existingItems = [], generatedItems = []) {
  const existingKeys = new Set(existingItems.map((i) => i.text.trim().toLowerCase()));
  const missingAuto = generatedItems.filter(
    (item) => !existingKeys.has(item.text.trim().toLowerCase())
  );
  return [...existingItems, ...missingAuto];
}
