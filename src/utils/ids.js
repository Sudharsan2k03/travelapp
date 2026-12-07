/**
 * Generates a compact, collision-resistant unique ID.
 * @param {string} [prefix]
 * @returns {string}
 */
export function generateId(prefix = '') {
  const random = Math.random().toString(36).substring(2, 10);
  const time = Date.now().toString(36);
  return prefix ? `${prefix}_${time}_${random}` : `${time}_${random}`;
}
