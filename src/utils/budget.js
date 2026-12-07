/**
 * Computes budget summary metrics for a trip.
 * @param {Array<{ amount: number }>} expenses
 * @param {number | null | undefined} budget
 * @returns {{
 *   totalSpent: number,
 *   budget: number | null,
 *   remaining: number | null,
 *   percentUsed: number,
 *   isWarning: boolean,
 *   isOverBudget: boolean
 * }}
 */
export function computeBudgetSummary(expenses = [], budget = null) {
  const totalSpent = (expenses || []).reduce((sum, e) => sum + (Number(e?.amount) || 0), 0);
  const numericBudget = budget !== null && budget !== undefined && Number(budget) > 0 ? Number(budget) : null;
  const remaining = numericBudget !== null ? numericBudget - totalSpent : null;
  const percentUsed = numericBudget !== null ? (totalSpent / numericBudget) * 100 : 0;

  return {
    totalSpent,
    budget: numericBudget,
    remaining,
    percentUsed,
    isWarning: numericBudget !== null && percentUsed >= 80 && percentUsed < 100,
    isOverBudget: numericBudget !== null && percentUsed >= 100,
  };
}

/**
 * Filters and sorts trip expenses by search query, categories, date range, amount range, and sort key.
 * @param {Array} expenses
 * @param {{
 *   search?: string,
 *   categories?: string[],
 *   dateFrom?: string | null,
 *   dateTo?: string | null,
 *   minAmount?: string | number | null,
 *   maxAmount?: string | number | null,
 *   sortBy?: 'date' | 'amount' | 'category'
 * }} filters
 * @returns {Array}
 */
export function filterAndSortExpenses(expenses = [], filters = {}) {
  const {
    search = '',
    categories = [],
    dateFrom = null,
    dateTo = null,
    minAmount = null,
    maxAmount = null,
    sortBy = 'date',
  } = filters;

  const q = (search || '').trim().toLowerCase();
  const catSet = Array.isArray(categories) && categories.length > 0 ? new Set(categories) : null;

  const fromMs = dateFrom
    ? new Date(new Date(dateFrom).setHours(0, 0, 0, 0)).getTime()
    : null;
  const toMs = dateTo
    ? new Date(new Date(dateTo).setHours(23, 59, 59, 999)).getTime()
    : null;

  const minNum =
    minAmount !== null && minAmount !== undefined && minAmount !== '' ? Number(minAmount) : null;
  const maxNum =
    maxAmount !== null && maxAmount !== undefined && maxAmount !== '' ? Number(maxAmount) : null;

  const filtered = (expenses || []).filter((exp) => {
    if (q) {
      const titleMatch = (exp.title || '').toLowerCase().includes(q);
      const noteMatch = (exp.note || '').toLowerCase().includes(q);
      if (!titleMatch && !noteMatch) return false;
    }
    if (catSet && !catSet.has(exp.category || 'Other')) {
      return false;
    }
    if (fromMs !== null || toMs !== null) {
      const expMs = new Date(exp.date).getTime();
      if (Number.isNaN(expMs)) return false;
      if (fromMs !== null && expMs < fromMs) return false;
      if (toMs !== null && expMs > toMs) return false;
    }
    const amt = Number(exp.amount) || 0;
    if (minNum !== null && !Number.isNaN(minNum) && amt < minNum) return false;
    if (maxNum !== null && !Number.isNaN(maxNum) && amt > maxNum) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'amount') {
      return Number(b.amount) - Number(a.amount);
    }
    if (sortBy === 'category') {
      return (a.category || '').localeCompare(b.category || '');
    }
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });
}
