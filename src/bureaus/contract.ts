/**
 * The contract between the app and OUR OWN backend (never a bureau directly).
 * Human-readable version: docs/BACKEND_CONTRACT.md. Keep the two in step.
 *
 * Everything the backend returns is untrusted until it passes the parsers
 * here. On any mismatch they throw a BureauError('UNAVAILABLE') with a fixed
 * message, so no response content (which could include personal data) ever
 * reaches the UI or logs.
 */
import {
  AccountStatus,
  AccountType,
  BureauError,
  BureauErrorCode,
  BureauId,
  BureauInfo,
  BureauReport,
  ConsentRecord,
  CreditAccount,
  CreditFactor,
  Enquiry,
  FactorGrade,
  FactorImpact,
  ScoreBand,
  ScoreHistoryPoint,
} from './types';

export const API_PREFIX = '/v1/bureaus';

/** Error body every non-2xx response should carry: `{ "error": { "code": "...", "message": "..." } }`. */
export const ERROR_CODES: readonly BureauErrorCode[] = [
  'CONSENT_REQUIRED',
  'NOT_CONFIGURED',
  'NO_RECORD',
  'OTP_INVALID',
  'UNAVAILABLE',
];

const BANDS: readonly ScoreBand[] = ['poor', 'fair', 'good', 'very_good', 'excellent'];
const ACCOUNT_TYPES: readonly AccountType[] = ['credit_card', 'home_loan', 'personal_loan', 'auto_loan', 'consumer_loan'];
const ACCOUNT_STATUSES: readonly AccountStatus[] = ['active', 'closed', 'overdue'];
const FACTOR_IDS: readonly CreditFactor['id'][] = ['payment_history', 'utilisation', 'credit_age', 'credit_mix', 'enquiries'];
const IMPACTS: readonly FactorImpact[] = ['high', 'medium', 'low'];
const GRADES: readonly FactorGrade[] = ['good', 'average', 'poor'];

const MAX_ITEMS = 200;
const MAX_TEXT = 300;

function bad(): never {
  throw new BureauError('UNAVAILABLE', 'The bureau returned an unexpected response. Please try again later.');
}

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === 'string' && v.length > 0 && v.length <= MAX_TEXT ? v : bad());
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : bad());
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]): T =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : bad();
const dateText = (v: unknown): string => {
  const s = text(v);
  return Number.isNaN(Date.parse(s)) ? bad() : s;
};
const list = (v: unknown): unknown[] => (Array.isArray(v) && v.length <= MAX_ITEMS ? v : bad());
const obj = (v: unknown): Obj => (isObj(v) ? v : bad());

export function isBureauErrorCode(v: unknown): v is BureauErrorCode {
  return typeof v === 'string' && (ERROR_CODES as readonly string[]).includes(v);
}

/** Reads `{ error: { code } }` if present. Returns undefined for anything else. */
export function parseErrorCode(body: unknown): BureauErrorCode | undefined {
  if (!isObj(body) || !isObj(body.error)) return undefined;
  return isBureauErrorCode(body.error.code) ? body.error.code : undefined;
}

/** `{ "challengeId": "..." }` */
export function parseChallenge(body: unknown): { challengeId: string } {
  return { challengeId: text(obj(body).challengeId) };
}

/** `{ "bureau": "experian", "grantedAt": "<ISO>", "expiresAt": "<ISO>" }` */
export function parseConsent(body: unknown, bureau: BureauId): ConsentRecord {
  const o = obj(body);
  if (o.bureau !== bureau) bad();
  const grantedAt = dateText(o.grantedAt);
  const expiresAt = dateText(o.expiresAt);
  if (Date.parse(expiresAt) <= Date.parse(grantedAt)) bad();
  return { bureau, grantedAt, expiresAt };
}

function parseAccount(v: unknown): CreditAccount {
  const o = obj(v);
  const history = list(o.paymentHistory);
  if (history.length > 36) bad();
  return {
    id: text(o.id),
    lender: text(o.lender),
    type: oneOf(o.type, ACCOUNT_TYPES),
    status: oneOf(o.status, ACCOUNT_STATUSES),
    limitOrAmount: num(o.limitOrAmount),
    outstanding: num(o.outstanding),
    openedOn: dateText(o.openedOn),
    paymentHistory: history.map((h) => (typeof h === 'boolean' ? h : bad())),
  };
}

function parseEnquiry(v: unknown): Enquiry {
  const o = obj(v);
  return { lender: text(o.lender), date: dateText(o.date), purpose: text(o.purpose) };
}

function parseFactor(v: unknown): CreditFactor {
  const o = obj(v);
  const value = num(o.value);
  if (value < 0 || value > 100) bad();
  return {
    id: oneOf(o.id, FACTOR_IDS),
    label: text(o.label),
    impact: oneOf(o.impact, IMPACTS),
    grade: oneOf(o.grade, GRADES),
    value,
    summary: text(o.summary),
  };
}

function parseHistoryPoint(v: unknown): ScoreHistoryPoint {
  const o = obj(v);
  const month = text(o.month);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) bad();
  return { month, score: num(o.score) };
}

/**
 * Validates a `GET /v1/bureaus/:id/report` body against the bureau it was
 * requested for, including that the score lies inside that bureau's range.
 */
export function parseReport(body: unknown, info: BureauInfo): BureauReport {
  const o = obj(body);
  if (o.bureau !== info.id) bad();
  const score = num(o.score);
  if (!Number.isInteger(score) || score < info.scoreMin || score > info.scoreMax) bad();
  return {
    bureau: info.id,
    score,
    band: oneOf(o.band, BANDS),
    fetchedAt: dateText(o.fetchedAt),
    history: list(o.history).map(parseHistoryPoint),
    accounts: list(o.accounts).map(parseAccount),
    enquiries: list(o.enquiries).map(parseEnquiry),
    factors: list(o.factors).map(parseFactor),
  };
}
