import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { SCHEMA_VERSION } from './storage';

/**
 * Validates an imported backup JSON object.
 * @param {any} payload
 * @returns {{ valid: boolean, error?: string, trips?: Array, settings?: object }}
 */
export function validateBackupPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Invalid backup file format.' };
  }
  if (typeof payload.app_schema_version !== 'number' || payload.app_schema_version > SCHEMA_VERSION) {
    return { valid: false, error: 'Unsupported backup schema version.' };
  }
  if (!Array.isArray(payload.trips)) {
    return { valid: false, error: 'Backup file is missing trips array.' };
  }

  for (const trip of payload.trips) {
    if (!trip || typeof trip !== 'object' || typeof trip.id !== 'string' || typeof trip.name !== 'string') {
      return { valid: false, error: 'Backup contains an invalid trip entry.' };
    }
  }

  return {
    valid: true,
    trips: payload.trips,
    settings: payload.settings && typeof payload.settings === 'object' ? payload.settings : null,
  };
}

/**
 * Exports trips and settings to a JSON file and opens the native share sheet.
 * @param {{ trips: Array, settings: object }} data
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function exportBackup({ trips, settings }) {
  try {
    const payload = {
      app_schema_version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      trips,
      settings,
    };

    const fileName = `travel-packing-backup-${new Date().toISOString().split('T')[0]}.json`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2), {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return { success: false, error: 'Sharing is not available on this device.' };
    }

    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/json',
      dialogTitle: 'Export Travel Packing Assistant Backup',
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: err?.message || 'Failed to export backup.' };
  }
}

/**
 * Picks a JSON backup file, reads it, and validates its schema.
 * @returns {Promise<{ cancelled?: boolean, valid: boolean, error?: string, trips?: Array, settings?: object }>}
 */
export async function pickAndValidateBackup() {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { cancelled: true, valid: false };
    }

    const fileUri = result.assets[0].uri;
    const content = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      return { valid: false, error: 'Selected file is not valid JSON.' };
    }

    return validateBackupPayload(parsed);
  } catch (err) {
    return { valid: false, error: err?.message || 'Failed to read backup file.' };
  }
}
