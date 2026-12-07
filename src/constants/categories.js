export const PACKING_CATEGORIES = [
  'Clothing',
  'Toiletries',
  'Documents',
  'Electronics',
  'Medicine',
  'Misc',
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Stay',
  'Shopping',
  'Activities',
  'Other',
];

export const BUILTIN_EXPENSE_CATEGORY_ICONS = {
  Food: 'restaurant-outline',
  Transport: 'car-outline',
  Stay: 'bed-outline',
  Shopping: 'bag-outline',
  Activities: 'ticket-outline',
  Other: 'ellipsis-horizontal-circle-outline',
};

/**
 * Returns icon name for built-in expense categories, or null for custom ones.
 * @param {string} categoryName
 * @returns {string | null}
 */
export function getExpenseCategoryIcon(categoryName) {
  return BUILTIN_EXPENSE_CATEGORY_ICONS[categoryName] || null;
}
