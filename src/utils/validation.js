/**
 * Validates trip form fields.
 * @param {{ name: string, startDate: string, endDate: string, budget?: string | number }} fields
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateTripForm({ name, startDate, endDate, budget }) {
  const errors = {};

  if (!name || !name.trim()) {
    errors.name = 'Trip name is required.';
  } else if (name.trim().length > 80) {
    errors.name = 'Trip name must be 80 characters or fewer.';
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime())) {
    errors.startDate = 'Please select a valid start date.';
  }
  if (Number.isNaN(end.getTime())) {
    errors.endDate = 'Please select a valid end date.';
  }
  if (!errors.startDate && !errors.endDate) {
    const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    if (endDay < startDay) {
      errors.endDate = 'End date must be on or after start date.';
    }
  }

  if (budget !== undefined && budget !== '' && budget !== null) {
    const num = Number(budget);
    if (Number.isNaN(num) || num < 0) {
      errors.budget = 'Budget must be a non-negative number.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates expense form fields.
 * @param {{ title: string, amount: string | number }} fields
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateExpenseForm({ title, amount }) {
  const errors = {};
  if (!title || !title.trim()) {
    errors.title = 'Expense title is required.';
  }
  const num = Number(amount);
  if (amount === '' || amount === null || amount === undefined || Number.isNaN(num) || num <= 0) {
    errors.amount = 'Amount must be greater than 0.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
