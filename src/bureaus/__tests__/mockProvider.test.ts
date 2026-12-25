import { BUREAUS, BUREAU_ORDER, getProvider } from '../registry';
import { MOCK_OTP, MockBureauProvider, bandFor } from '../mockProvider';
import { BureauError, UserIdentity } from '../types';

// Obviously fake details, never real personal data.
const identity: UserIdentity = {
  fullName: 'Demo User',
  pan: 'ABCDE1234F',
  mobile: '9876543210',
  dateOfBirth: '1990-01-01',
};

const newProvider = (seed = 11) => new MockBureauProvider(BUREAUS.cibil, seed);

/** Runs a provider call to completion while the fake clock skips its simulated delay. */
async function settle<T>(p: Promise<T>): Promise<T> {
  // Attach the rejection handler first so a rejecting promise is never "unhandled".
  const outcome = p.then(
    (value) => ({ value }),
    (error: unknown) => ({ error }),
  );
  await jest.advanceTimersByTimeAsync(2_000);
  const r = await outcome;
  if ('error' in r) throw r.error;
  return r.value;
}

async function connect(p: MockBureauProvider) {
  const { challengeId } = await settle(p.requestVerification(identity));
  return settle(p.confirmVerification(challengeId, MOCK_OTP));
}

async function codeOf(p: Promise<unknown>) {
  try {
    await settle(p);
  } catch (e) {
    expect(e).toBeInstanceOf(BureauError);
    return (e as BureauError).code;
  }
  throw new Error('expected the call to reject');
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-06-15T10:00:00Z'));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('MockBureauProvider: provider contract', () => {
  it('is never live', () => {
    expect(newProvider().isLive).toBe(false);
  });

  it('exposes the bureau info it was built with', () => {
    expect(newProvider().info).toBe(BUREAUS.cibil);
  });
});

describe('MockBureauProvider: consent and OTP', () => {
  it('rejects fetchReport before any verification with CONSENT_REQUIRED', async () => {
    expect(await codeOf(newProvider().fetchReport(identity))).toBe('CONSENT_REQUIRED');
  });

  it('rejects a wrong OTP with OTP_INVALID and grants no consent', async () => {
    const p = newProvider();
    const { challengeId } = await settle(p.requestVerification(identity));
    expect(await codeOf(p.confirmVerification(challengeId, '000000'))).toBe('OTP_INVALID');
    expect(await codeOf(p.fetchReport(identity))).toBe('CONSENT_REQUIRED');
  });

  it('rejects the right OTP with an unknown challenge id', async () => {
    const p = newProvider();
    await settle(p.requestVerification(identity));
    expect(await codeOf(p.confirmVerification('not-a-real-challenge', MOCK_OTP))).toBe('OTP_INVALID');
  });

  it('rejects confirmation when no verification was ever requested', async () => {
    expect(await codeOf(newProvider().confirmVerification('anything', MOCK_OTP))).toBe('OTP_INVALID');
  });

  it('records a consent that expires after 180 days', async () => {
    const consent = await connect(newProvider());
    expect(consent.bureau).toBe('cibil');
    const days = (Date.parse(consent.expiresAt) - Date.parse(consent.grantedAt)) / 86_400_000;
    expect(days).toBe(180);
  });

  it('returns a report once verified', async () => {
    const p = newProvider();
    await connect(p);
    const report = await settle(p.fetchReport(identity));
    expect(report.bureau).toBe('cibil');
  });

  it('requires consent again after it expires', async () => {
    const p = newProvider();
    await connect(p);
    jest.setSystemTime(new Date('2026-06-15T10:00:00Z').getTime() + 181 * 86_400_000);
    expect(await codeOf(p.fetchReport(identity))).toBe('CONSENT_REQUIRED');
  });

  it('still allows a fetch just inside the consent window', async () => {
    const p = newProvider();
    await connect(p);
    jest.setSystemTime(new Date('2026-06-15T10:00:00Z').getTime() + 179 * 86_400_000);
    await expect(settle(p.fetchReport(identity))).resolves.toBeDefined();
  });

  it('revokeConsent blocks further fetches', async () => {
    const p = newProvider();
    await connect(p);
    await p.revokeConsent();
    expect(await codeOf(p.fetchReport(identity))).toBe('CONSENT_REQUIRED');
  });

  it('revokeConsent invalidates a pending challenge', async () => {
    const p = newProvider();
    const { challengeId } = await settle(p.requestVerification(identity));
    await p.revokeConsent();
    expect(await codeOf(p.confirmVerification(challengeId, MOCK_OTP))).toBe('OTP_INVALID');
  });

  it('keeps consent separate for each provider instance', async () => {
    const a = newProvider(11);
    const b = newProvider(11);
    await connect(a);
    expect(await codeOf(b.fetchReport(identity))).toBe('CONSENT_REQUIRED');
  });

  it('BureauError carries its code, message and name', () => {
    const e = new BureauError('NO_RECORD', 'nothing here');
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe('BureauError');
    expect(e.code).toBe('NO_RECORD');
    expect(e.message).toBe('nothing here');
  });
});

describe('MockBureauProvider: report shape', () => {
  async function report(seed = 11) {
    const p = newProvider(seed);
    await connect(p);
    return settle(p.fetchReport(identity));
  }

  it('keeps the score inside the demo range and the band matches it', async () => {
    const r = await report();
    expect(r.score).toBeGreaterThanOrEqual(690);
    expect(r.score).toBeLessThanOrEqual(830);
    expect(r.band).toBe(bandFor(r.score));
  });

  it('is deterministic for a given seed and differs across seeds', async () => {
    const a = await report(11);
    const b = await report(11);
    const c = await report(23);
    expect(b.score).toBe(a.score);
    expect(b.accounts).toEqual(a.accounts);
    expect(c.score).not.toBe(a.score);
  });

  it('has 12 months of history ending on the current score', async () => {
    const r = await report();
    expect(r.history).toHaveLength(12);
    expect(r.history[11].score).toBe(r.score);
    expect(r.history[11].month).toBe('2026-06');
    expect(r.history[0].month).toBe('2025-07');
  });

  it('has three accounts with distinct lenders and 12-month payment history', async () => {
    const r = await report();
    expect(r.accounts).toHaveLength(3);
    expect(new Set(r.accounts.map((a) => a.lender)).size).toBe(3);
    r.accounts.forEach((a) => expect(a.paymentHistory).toHaveLength(12));
  });

  it('keeps closed accounts at zero outstanding and outstanding under the limit', async () => {
    const r = await report();
    r.accounts.forEach((a) => {
      expect(a.outstanding).toBeLessThanOrEqual(a.limitOrAmount);
      if (a.status === 'closed') expect(a.outstanding).toBe(0);
    });
  });

  it('lists all five factors with progress values from 0 to 100', async () => {
    const r = await report();
    expect(r.factors.map((f) => f.id)).toEqual([
      'payment_history',
      'utilisation',
      'credit_age',
      'credit_mix',
      'enquiries',
    ]);
    r.factors.forEach((f) => {
      expect(f.value).toBeGreaterThanOrEqual(0);
      expect(f.value).toBeLessThanOrEqual(100);
    });
  });

  it('has two enquiries with distinct lenders, dated in the past', async () => {
    const r = await report();
    expect(r.enquiries).toHaveLength(2);
    expect(r.enquiries[0].lender).not.toBe(r.enquiries[1].lender);
    r.enquiries.forEach((e) => expect(Date.parse(e.date)).toBeLessThan(Date.now()));
  });

  it('stamps fetchedAt with a valid time that is not in the future', async () => {
    const start = Date.parse('2026-06-15T10:00:00Z');
    const r = await report();
    const t = Date.parse(r.fetchedAt);
    expect(Number.isNaN(t)).toBe(false);
    expect(t).toBeGreaterThanOrEqual(start);
    expect(t).toBeLessThanOrEqual(Date.now());
  });
});

describe('registry', () => {
  it('lists the four bureaus in display order', () => {
    expect(BUREAU_ORDER).toEqual(['cibil', 'experian', 'crif', 'equifax']);
  });

  it('has a provider for every bureau, all still mocks', () => {
    BUREAU_ORDER.forEach((id) => {
      const p = getProvider(id);
      expect(p.info.id).toBe(id);
      expect(p.isLive).toBe(false);
    });
  });

  it('uses the 300-900 score range for every bureau', () => {
    Object.values(BUREAUS).forEach((b) => {
      expect(b.scoreMin).toBe(300);
      expect(b.scoreMax).toBe(900);
    });
  });
});
