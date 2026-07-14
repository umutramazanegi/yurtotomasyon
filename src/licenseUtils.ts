import { LicenseInfo } from './types';

// Simple check-summed license key format:
// POLI-[DURATION]-[RANDOM_HEX]-[SUM]
// e.g., POLI-1AY-A7F9D-25
// Duration types: '1AY', '3AY', '6AY', '1YIL'

export function generateLicenseKey(type: '1-Ay' | '3-Ay' | '6-Ay' | '1-Yıl'): string {
  const durationMap = {
    '1-Ay': '1AY',
    '3-Ay': '3AY',
    '6-Ay': '6AY',
    '1-Yıl': '1YIL'
  };
  const code = durationMap[type];
  const randomHex = Math.random().toString(16).substring(2, 7).toUpperCase();
  
  // Calculate a simple checksum of the characters to make it look realistic
  let sum = 0;
  const combined = `${code}${randomHex}`;
  for (let i = 0; i < combined.length; i++) {
    sum += combined.charCodeAt(i);
  }
  const check = sum % 97;

  return `POLI-${code}-${randomHex}-${String(check).padStart(2, '0')}`;
}

export function validateLicenseKey(key: string): { isValid: boolean; type: LicenseInfo['type']; months: number } | null {
  const trimmed = key.trim().toUpperCase();
  if (!trimmed.startsWith('POLI-')) {
    return null;
  }

  const parts = trimmed.split('-');
  if (parts.length !== 4) {
    return null;
  }

  const [, code, randomHex, checkStr] = parts;
  const combined = `${code}${randomHex}`;
  let sum = 0;
  for (let i = 0; i < combined.length; i++) {
    sum += combined.charCodeAt(i);
  }
  const check = sum % 97;

  if (String(check).padStart(2, '0') !== checkStr) {
    return null;
  }

  let type: LicenseInfo['type'] = 'Deneme';
  let months = 1;

  if (code === '1AY') {
    type = '1-Ay';
    months = 1;
  } else if (code === '3AY') {
    type = '3-Ay';
    months = 3;
  } else if (code === '6AY') {
    type = '6-Ay';
    months = 6;
  } else if (code === '1YIL') {
    type = '1-Yıl';
    months = 12;
  } else {
    return null;
  }

  return { isValid: true, type, months };
}

// Generate some sample license keys for immediate testing in UI
export const testKeys = {
  oneMonth: 'POLI-1AY-B7E5A-33',
  threeMonths: 'POLI-3AY-D2C8F-78',
  sixMonths: 'POLI-6AY-E4F2B-01',
  oneYear: 'POLI-1YIL-A9D8C-47'
};

export function calculateExpiryDate(startDateStr: string, months: number): string {
  const date = new Date(startDateStr);
  date.setMonth(date.getMonth() + months);
  
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  
  return `${yyyy}-${mm}-${dd}`;
}

export function getDaysRemaining(expiryDateStr: string): number {
  const expiry = new Date(expiryDateStr);
  const today = new Date();
  
  // Set times to midnight to calculate full days
  expiry.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  
  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}
