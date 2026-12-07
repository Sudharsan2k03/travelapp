export const HILL_STATIONS = [
  'Ooty',
  'Kodaikanal',
  'Munnar',
  'Coorg',
  'Kodagu',
  'Wayanad',
  'Yercaud',
  'Valparai',
  'Manali',
  'Shimla',
  'Darjeeling',
  'Gangtok',
  'Leh',
  'Mussoorie',
  'Nainital',
];

/**
 * Checks whether a destination is an Indian hill station.
 * @param {string} name
 * @param {string} country
 * @returns {boolean}
 */
export function isIndianHillStation(name = '', country = '') {
  const normalizedCountry = (country || '').trim().toUpperCase();
  if (normalizedCountry !== 'IN' && normalizedCountry !== 'INDIA') {
    return false;
  }
  const normalizedName = (name || '').trim().toLowerCase();
  if (!normalizedName) return false;
  return HILL_STATIONS.some((station) => {
    const target = station.toLowerCase();
    return normalizedName === target || normalizedName.includes(target);
  });
}
