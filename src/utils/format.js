import { CURRENCY_LOCALE, DEFAULT_CURRENCY } from '../constants/currencies';

const inrFormatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
  style: 'currency',
  currency: DEFAULT_CURRENCY,
  maximumFractionDigits: 0,
});

/**
 * Formats a numeric amount in INR.
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return inrFormatter.format(0);
  return inrFormatter.format(num);
}

/**
 * Formats an ISO date string to a readable short date (e.g., "12 Dec 2026").
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats a date range (e.g., "12 Dec – 18 Dec 2026").
 * @param {string} startIso
 * @param {string} endIso
 * @returns {string}
 */
export function formatDateRange(startIso, endIso) {
  if (!startIso || !endIso) return '';
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';

  const sameYear = start.getFullYear() === end.getFullYear();
  const startStr = start.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endStr = end.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

/**
 * Returns the inclusive number of days between start and end ISO dates.
 * @param {string} startIso
 * @param {string} endIso
 * @returns {number}
 */
export function getTripDays(startIso, endIso) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diffMs = endDay.getTime() - startDay.getTime();
  return Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1);
}

/**
 * Returns trip status and days until start.
 * @param {string} startIso
 * @param {string} endIso
 * @returns {{ status: 'upcoming' | 'ongoing' | 'completed', label: string, daysUntil: number }}
 */
export function getTripStatus(startIso, endIso) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const start = new Date(startIso);
  const end = new Date(endIso);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { status: 'upcoming', label: 'Upcoming', daysUntil: 0 };
  }

  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();

  if (today < startDay) {
    const daysUntil = Math.ceil((startDay - today) / (1000 * 60 * 60 * 24));
    return {
      status: 'upcoming',
      label: daysUntil === 1 ? 'Starts tomorrow' : `In ${daysUntil} days`,
      daysUntil,
    };
  }
  if (today <= endDay) {
    return { status: 'ongoing', label: 'In progress', daysUntil: 0 };
  }
  return { status: 'completed', label: 'Completed', daysUntil: -1 };
}

/**
 * Converts Celsius to Fahrenheit if units === 'imperial'.
 * @param {number} celsius
 * @param {'metric' | 'imperial'} units
 * @returns {number}
 */
export function convertTemp(celsius, units = 'metric') {
  if (units === 'imperial') {
    return Math.round((celsius * 9) / 5 + 32);
  }
  return Math.round(celsius);
}

/**
 * Formats temperature with unit symbol.
 * @param {number} celsius
 * @param {'metric' | 'imperial'} units
 * @returns {string}
 */
export function formatTemp(celsius, units = 'metric') {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return '--';
  return `${convertTemp(celsius, units)}°${units === 'imperial' ? 'F' : 'C'}`;
}

/**
 * Formats wind speed from m/s to km/h or mph.
 * @param {number} speedMs
 * @param {'metric' | 'imperial'} units
 * @returns {string}
 */
export function formatWindSpeed(speedMs, units = 'metric') {
  if (speedMs === null || speedMs === undefined || Number.isNaN(speedMs)) return '--';
  if (units === 'imperial') {
    return `${Math.round(speedMs * 2.237)} mph`;
  }
  return `${Math.round(speedMs * 3.6)} km/h`;
}
