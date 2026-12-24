/**
 * Provider-agnostic credit bureau contract.
 *
 * Every bureau (CIBIL, Experian, CRIF High Mark, Equifax) implements
 * `CreditBureauProvider`. The UI only ever talks to this interface, so a real,
 * licensed integration can replace the mock one without touching any screen.
 */

export type BureauId = 'cibil' | 'experian' | 'crif' | 'equifax';

export type ScoreBand = 'poor' | 'fair' | 'good' | 'very_good' | 'excellent';

export type AccountType = 'credit_card' | 'home_loan' | 'personal_loan' | 'auto_loan' | 'consumer_loan';

export type AccountStatus = 'active' | 'closed' | 'overdue';

export interface BureauInfo {
  id: BureauId;
  name: string;
  shortName: string;
  /** Accent colour for this bureau's tab and chips (our own palette). */
  accent: string;
  scoreMin: number;
  scoreMax: number;
}

export interface CreditAccount {
  id: string;
  lender: string;
  type: AccountType;
  status: AccountStatus;
  limitOrAmount: number;
  outstanding: number;
  openedOn: string; // ISO date
  /** Last 12 months, oldest first. true = paid on time. */
  paymentHistory: boolean[];
}

export interface Enquiry {
  lender: string;
  date: string; // ISO date
  purpose: string;
}

export type FactorImpact = 'high' | 'medium' | 'low';
export type FactorGrade = 'good' | 'average' | 'poor';

export interface CreditFactor {
  id: 'payment_history' | 'utilisation' | 'credit_age' | 'credit_mix' | 'enquiries';
  label: string;
  impact: FactorImpact;
  grade: FactorGrade;
  /** 0-100 for the progress bar. */
  value: number;
  summary: string;
}

export interface ScoreHistoryPoint {
  month: string; // 'YYYY-MM'
  score: number;
}

export interface BureauReport {
  bureau: BureauId;
  score: number;
  band: ScoreBand;
  fetchedAt: string; // ISO timestamp
  history: ScoreHistoryPoint[];
  accounts: CreditAccount[];
  enquiries: Enquiry[];
  factors: CreditFactor[];
}

export interface ConsentRecord {
  bureau: BureauId;
  grantedAt: string;
  /** Consents expire; the app must re-ask. */
  expiresAt: string;
}

/** Why a report could not be returned right now. */
export type BureauErrorCode =
  | 'CONSENT_REQUIRED'
  | 'NOT_CONFIGURED'
  | 'NO_RECORD'
  | 'OTP_INVALID'
  | 'UNAVAILABLE';

export class BureauError extends Error {
  constructor(
    public readonly code: BureauErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'BureauError';
  }
}

export interface UserIdentity {
  fullName: string;
  /** Masked on screen; never logged. */
  pan: string;
  mobile: string;
  dateOfBirth: string;
}

export interface CreditBureauProvider {
  readonly info: BureauInfo;

  /** True if this provider is wired to a real, licensed data source. */
  readonly isLive: boolean;

  /** Start identity verification (e.g. send an OTP to the user's mobile). */
  requestVerification(identity: UserIdentity): Promise<{ challengeId: string }>;

  /** Complete verification and record the user's consent. */
  confirmVerification(challengeId: string, otp: string): Promise<ConsentRecord>;

  /** Fetch the report. Must throw BureauError('CONSENT_REQUIRED') without consent. */
  fetchReport(identity: UserIdentity): Promise<BureauReport>;

  /** Withdraw consent and delete anything cached for this bureau. */
  revokeConsent(): Promise<void>;
}
