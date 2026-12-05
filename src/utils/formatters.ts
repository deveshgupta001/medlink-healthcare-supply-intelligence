/**
 * Extracts the concise facility code (e.g. "Facility A") from a full display name.
 */
export function formatFacilityShortName(displayName: string): string {
  return displayName.split(' — ')[0] ?? displayName;
}

/**
 * Escapes and formula-neutralizes a value for RFC 4180 CSV export.
 */
export function escapeCsvField(value: string | number): string {
  const str = String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}
