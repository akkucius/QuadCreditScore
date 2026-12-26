import { BureauId } from './types';

/**
 * Build-time switches for going live. Defaults keep every bureau on the mock.
 *
 * EXPO_PUBLIC_QCS_API_BASE_URL    our backend, e.g. https://api.example.com (https only, see below)
 * EXPO_PUBLIC_QCS_LIVE_BUREAUS    comma list of bureau ids to switch live, e.g. "experian"
 *
 * EXPO_PUBLIC_* values are compiled into the app bundle and are readable by anyone who has the app.
 * Never put a secret, key or bureau credential in them. Credentials live on the backend only.
 */
export interface BureauConfig {
  /** Validated backend origin without a trailing slash, or null if unset or unsafe. */
  baseUrl: string | null;
  /** Bureaus the build asks to run against the backend. Others stay on the mock. */
  liveBureaus: BureauId[];
}

const ALL_IDS: readonly BureauId[] = ['cibil', 'experian', 'crif', 'equifax'];

/** Plain http is allowed only for local development hosts. */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2']);

export function normaliseBaseUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  const httpsOk = u.protocol === 'https:';
  const localHttpOk = u.protocol === 'http:' && LOCAL_HOSTS.has(u.hostname);
  if (!httpsOk && !localHttpOk) return null;
  // Credentials, query strings and fragments in the base URL would leak into every request.
  if (u.username || u.password || u.search || u.hash) return null;
  return `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
}

export function parseLiveBureaus(raw: string | undefined): BureauId[] {
  if (!raw) return [];
  const wanted = raw.split(',').map((s) => s.trim().toLowerCase());
  return ALL_IDS.filter((id) => wanted.includes(id));
}

export function readBureauConfig(env: {
  EXPO_PUBLIC_QCS_API_BASE_URL?: string;
  EXPO_PUBLIC_QCS_LIVE_BUREAUS?: string;
}): BureauConfig {
  return {
    baseUrl: normaliseBaseUrl(env.EXPO_PUBLIC_QCS_API_BASE_URL),
    liveBureaus: parseLiveBureaus(env.EXPO_PUBLIC_QCS_LIVE_BUREAUS),
  };
}
