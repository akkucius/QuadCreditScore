import { parseChallenge, parseConsent, parseErrorCode, parseReport } from '../contract';
import { BureauError } from '../types';
import { info, validConsent, validReport } from './fixtures';

const rejects = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(BureauError);
    expect((e as BureauError).code).toBe('UNAVAILABLE');
    return;
  }
  throw new Error('expected the parser to throw');
};

describe('parseReport', () => {
  it('accepts a valid report', () => {
    const r = parseReport(validReport(), info);
    expect(r.score).toBe(742);
    expect(r.accounts[0].paymentHistory).toEqual([true, true, false, true]);
  });

  it('drops unknown fields instead of passing them on', () => {
    const r = parseReport({ ...validReport(), pan: 'ABCDE1234F', extra: 1 }, info) as unknown as Record<string, unknown>;
    expect(r.pan).toBeUndefined();
    expect(r.extra).toBeUndefined();
  });

  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'ok'],
  ])('rejects %s', (_n, body) => rejects(() => parseReport(body, info)));

  it('rejects a report for a different bureau', () => {
    rejects(() => parseReport({ ...validReport(), bureau: 'cibil' }, info));
  });

  it.each([
    ['below range', 299],
    ['above range', 901],
    ['a fraction', 742.5],
    ['NaN', NaN],
    ['a string', '742'],
  ])('rejects a score that is %s', (_n, score) => rejects(() => parseReport({ ...validReport(), score }, info)));

  it('rejects an unknown band, account type or status', () => {
    rejects(() => parseReport({ ...validReport(), band: 'legendary' }, info));
    const r = validReport();
    r.accounts[0].type = 'yacht_loan';
    rejects(() => parseReport(r, info));
    const s = validReport();
    s.accounts[0].status = 'vanished';
    rejects(() => parseReport(s, info));
  });

  it('rejects non-boolean payment history, bad dates and bad months', () => {
    const a = validReport();
    (a.accounts[0].paymentHistory as unknown[])[0] = 'yes';
    rejects(() => parseReport(a, info));
    rejects(() => parseReport({ ...validReport(), fetchedAt: 'yesterday' }, info));
    const h = validReport();
    h.history[0].month = '2026-13';
    rejects(() => parseReport(h, info));
  });

  it('rejects factor values outside 0-100', () => {
    const r = validReport();
    r.factors[0].value = 101;
    rejects(() => parseReport(r, info));
  });

  it('rejects missing arrays and oversized lists', () => {
    const { accounts: _drop, ...rest } = validReport();
    rejects(() => parseReport(rest, info));
    rejects(() => parseReport({ ...validReport(), enquiries: new Array(201).fill(validReport().enquiries[0]) }, info));
  });

  it('rejects empty or overlong text', () => {
    const r = validReport();
    r.accounts[0].lender = '';
    rejects(() => parseReport(r, info));
    const l = validReport();
    l.accounts[0].lender = 'x'.repeat(301);
    rejects(() => parseReport(l, info));
  });

  it('never puts response content in the error message', () => {
    try {
      parseReport({ ...validReport(), score: 'ABCDE1234F' }, info);
    } catch (e) {
      expect((e as Error).message).not.toContain('ABCDE1234F');
    }
  });
});

describe('parseConsent and parseChallenge', () => {
  it('accepts a valid consent for the right bureau', () => {
    expect(parseConsent(validConsent(), 'experian').bureau).toBe('experian');
  });

  it('rejects wrong bureau, bad dates and expiry not after grant', () => {
    rejects(() => parseConsent(validConsent(), 'cibil'));
    rejects(() => parseConsent({ ...validConsent(), grantedAt: 'x' }, 'experian'));
    rejects(() => parseConsent({ ...validConsent(), expiresAt: '2026-06-15T10:00:00Z' }, 'experian'));
  });

  it('requires a non-empty challengeId string', () => {
    expect(parseChallenge({ challengeId: 'abc' })).toEqual({ challengeId: 'abc' });
    rejects(() => parseChallenge({}));
    rejects(() => parseChallenge({ challengeId: '' }));
    rejects(() => parseChallenge({ challengeId: 5 }));
  });
});

describe('parseErrorCode', () => {
  it('reads a known code and ignores everything else', () => {
    expect(parseErrorCode({ error: { code: 'NO_RECORD' } })).toBe('NO_RECORD');
    expect(parseErrorCode({ error: { code: 'WHATEVER' } })).toBeUndefined();
    expect(parseErrorCode({ error: 'NO_RECORD' })).toBeUndefined();
    expect(parseErrorCode(null)).toBeUndefined();
  });
});
