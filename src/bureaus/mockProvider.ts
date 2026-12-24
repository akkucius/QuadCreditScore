import {
  BureauError,
  BureauInfo,
  BureauReport,
  ConsentRecord,
  CreditAccount,
  CreditBureauProvider,
  CreditFactor,
  Enquiry,
  ScoreBand,
  ScoreHistoryPoint,
  UserIdentity,
} from './types';

/** Demo OTP accepted by every mock provider. */
export const MOCK_OTP = '123456';

const CONSENT_DAYS = 180;

/** Small deterministic PRNG so each bureau always shows the same demo data. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bandFor(score: number): ScoreBand {
  if (score >= 800) return 'excellent';
  if (score >= 750) return 'very_good';
  if (score >= 700) return 'good';
  if (score >= 650) return 'fair';
  return 'poor';
}

// Fictional lenders only: this is synthetic demo data, not real records.
const LENDERS = ['Northwind Bank', 'Lakeview Finance', 'Cedar Credit Union', 'Harbor Capital', 'Maple Trust Bank'];
const PURPOSES = ['Credit card', 'Personal loan', 'Auto loan', 'Home loan'];

function monthsBack(n: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 7);
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

function buildReport(info: BureauInfo, seed: number): BureauReport {
  const rnd = mulberry32(seed);
  const score = Math.round(690 + rnd() * 140); // 690-830
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  // Distinct lenders per account so the demo data looks realistic.
  const lenderStart = Math.floor(rnd() * LENDERS.length);
  const lender = (i: number) => LENDERS[(lenderStart + i) % LENDERS.length];

  const history: ScoreHistoryPoint[] = Array.from({ length: 12 }, (_, i) => ({
    month: monthsBack(11 - i),
    score: Math.round(score - 35 + (i / 11) * 35 + (rnd() - 0.5) * 14),
  }));
  history[11].score = score;

  const accounts: CreditAccount[] = [
    {
      id: `${info.id}-a1`,
      lender: lender(0),
      type: 'credit_card',
      status: 'active',
      limitOrAmount: 200_000,
      outstanding: Math.round(30_000 + rnd() * 60_000),
      openedOn: isoDaysAgo(1400),
      paymentHistory: Array.from({ length: 12 }, () => rnd() > 0.04),
    },
    {
      id: `${info.id}-a2`,
      lender: lender(1),
      type: 'personal_loan',
      status: 'active',
      limitOrAmount: 500_000,
      outstanding: Math.round(120_000 + rnd() * 200_000),
      openedOn: isoDaysAgo(700),
      paymentHistory: Array.from({ length: 12 }, () => true),
    },
    {
      id: `${info.id}-a3`,
      lender: lender(2),
      type: 'auto_loan',
      status: 'closed',
      limitOrAmount: 650_000,
      outstanding: 0,
      openedOn: isoDaysAgo(2400),
      paymentHistory: Array.from({ length: 12 }, () => true),
    },
  ];

  const enquiries: Enquiry[] = [
    { lender: lender(3), date: isoDaysAgo(40), purpose: pick(PURPOSES) },
    { lender: lender(4), date: isoDaysAgo(210), purpose: pick(PURPOSES) },
  ];

  const card = accounts[0];
  const utilisation = Math.round((card.outstanding / card.limitOrAmount) * 100);
  const onTime = Math.round(
    (accounts.flatMap((a) => a.paymentHistory).filter(Boolean).length /
      accounts.flatMap((a) => a.paymentHistory).length) *
      100,
  );

  const factors: CreditFactor[] = [
    {
      id: 'payment_history',
      label: 'Payment history',
      impact: 'high',
      grade: onTime >= 98 ? 'good' : onTime >= 90 ? 'average' : 'poor',
      value: onTime,
      summary: `${onTime}% of payments in the last 12 months were on time.`,
    },
    {
      id: 'utilisation',
      label: 'Card utilisation',
      impact: 'high',
      grade: utilisation <= 30 ? 'good' : utilisation <= 50 ? 'average' : 'poor',
      value: Math.max(0, 100 - utilisation),
      summary: `You are using ${utilisation}% of your card limit. Under 30% is healthy.`,
    },
    {
      id: 'credit_age',
      label: 'Credit age',
      impact: 'medium',
      grade: 'good',
      value: 78,
      summary: 'Your oldest account is over six years old.',
    },
    {
      id: 'credit_mix',
      label: 'Credit mix',
      impact: 'low',
      grade: 'average',
      value: 60,
      summary: 'A mix of cards and loans helps. You have both.',
    },
    {
      id: 'enquiries',
      label: 'Recent enquiries',
      impact: 'low',
      grade: enquiries.length <= 2 ? 'good' : 'average',
      value: Math.max(0, 100 - enquiries.length * 15),
      summary: `${enquiries.length} lender enquiries in the last 12 months.`,
    },
  ];

  return {
    bureau: info.id,
    score,
    band: bandFor(score),
    fetchedAt: new Date().toISOString(),
    history,
    accounts,
    enquiries,
    factors,
  };
}

/**
 * Demo provider: returns synthetic data after a simulated OTP step.
 * It never contacts any server and stores nothing outside memory.
 */
export class MockBureauProvider implements CreditBureauProvider {
  readonly isLive = false;
  private consent: ConsentRecord | null = null;
  private challenge: string | null = null;

  constructor(
    readonly info: BureauInfo,
    private readonly seed: number,
  ) {}

  async requestVerification(_identity: UserIdentity) {
    await delay(500);
    this.challenge = `mock-${this.info.id}-${Date.now()}`;
    return { challengeId: this.challenge };
  }

  async confirmVerification(challengeId: string, otp: string): Promise<ConsentRecord> {
    await delay(500);
    if (challengeId !== this.challenge || otp !== MOCK_OTP) {
      throw new BureauError('OTP_INVALID', 'That code is not correct. Please try again.');
    }
    const now = new Date();
    this.consent = {
      bureau: this.info.id,
      grantedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + CONSENT_DAYS * 86_400_000).toISOString(),
    };
    return this.consent;
  }

  async fetchReport(_identity: UserIdentity): Promise<BureauReport> {
    await delay(700);
    if (!this.consent || new Date(this.consent.expiresAt) < new Date()) {
      throw new BureauError('CONSENT_REQUIRED', `Please verify with ${this.info.shortName} to view your report.`);
    }
    return buildReport(this.info, this.seed);
  }

  async revokeConsent() {
    this.consent = null;
    this.challenge = null;
  }
}

function delay(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}
