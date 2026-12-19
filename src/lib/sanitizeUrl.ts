const CONTROL_OR_SPACE_RE = /[\u0000-\u001f\u007f]/;

/**
 * Allows only safe https: URLs or single-leading-slash relative paths.
 * Rejects javascript:, data:, vbscript:, http:, protocol-relative //, and control characters.
 */
export function sanitizeImageUrl(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_OR_SPACE_RE.test(trimmed)) return '';

  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

/**
 * Sanitizes Leaflet tile template URLs while preserving {z}, {x}, {y} placeholders.
 */
export function sanitizeTileUrlTemplate(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_OR_SPACE_RE.test(trimmed)) return '';

  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed;
  }

  try {
    const probe = trimmed.replace(/\{[zxy]\}/gi, '0');
    const parsed = new URL(probe);
    return parsed.protocol === 'https:' ? trimmed : '';
  } catch {
    return '';
  }
}

/**
 * Restricts dynamic local JSON bundle fetches to /data/v1/ without path traversal.
 */
export function sanitizeLocalDataPath(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/data/v1/') ||
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    CONTROL_OR_SPACE_RE.test(trimmed)
  ) {
    return '';
  }
  return trimmed;
}

export function sanitizeHexColor(raw: unknown, fallback = '#34d399'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}
